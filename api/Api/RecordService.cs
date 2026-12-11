using System.Net;
using System.Text.Json;
using Data;
using Data.Entities;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Api;

public record VisitDto(Guid Id, DateOnly VisitDate, string Place, int? GestationWeeks, decimal? WeightKg, int? BpSystolic, int? BpDiastolic,
    int? Pulse, bool? Oedema, string? UrineProtein, string? UrineSugar, decimal? HbGdl, int? FundalHeightCm, string? Presentation,
    int? FetalHeartRate, bool? FetalMovement, string? Notes, DateOnly? NextAppointment, DateTimeOffset UpdatedAt)
{
    public static VisitDto From(AntenatalVisit v) => new(v.Id, v.VisitDate, v.Place, v.GestationWeeks, v.WeightKg, v.BpSystolic, v.BpDiastolic,
        v.Pulse, v.Oedema, v.UrineProtein, v.UrineSugar, v.HbGdl, v.FundalHeightCm, v.Presentation, v.FetalHeartRate, v.FetalMovement,
        v.Notes, v.NextAppointment, v.UpdatedAt);
}

public record ColourDto(Guid Id, string Phase, string Colour, List<string> Factors, string? Note, DateTimeOffset CreatedAt)
{
    public static ColourDto From(ColourCodeChange c) =>
        new(c.Id, c.Phase, c.Colour, RecordRules.Read<List<string>>(c.Factors) ?? [], c.Note, c.CreatedAt);
}

public record PregnancyDto(Guid Id, Guid PatientId, string Status, string? RegistrationNo, DateOnly? Lnmp, bool LnmpUncertain, DateOnly? Edd,
    DateOnly? Redd, int? Gravida, int? ParaBirths, int? ParaLosses, decimal? HeightCm, decimal? PrePregnancyWeightKg, decimal? BookingWeightKg,
    string? Colour, string? ColourPhase, MotherRecordDoc Record, int Version, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt,
    List<VisitDto> Visits, List<ColourDto> Colours);

public record ChildSummaryDto(Guid Id, string DisplayName, string Sex, DateOnly DateOfBirth);

public record MeasurementDto(Guid Id, DateOnly MeasuredOn, decimal? WeightKg, decimal? LengthCm, bool Standing, decimal? HeadCm,
    string? WeightStatus, string? LengthStatus, string? BmiStatus);

public record ImmunisationDto(Guid Id, string VaccineCode, DateOnly GivenOn, string? BatchNo);
public record MilestoneDto(string ItemCode, DateOnly AchievedOn);

public record ChildDto(Guid Id, Guid MotherPatientId, Guid? PregnancyId, string DisplayName, string Sex, DateOnly DateOfBirth, string Region,
    ChildRecordDoc Record, int Version, List<MeasurementDto> Measurements, List<ImmunisationDto> Immunisations, List<MilestoneDto> Milestones);

public record BookDto(Guid PatientId, string DisplayName, List<PregnancyDto> Pregnancies, List<ChildSummaryDto> Children);

/// <summary>
/// R1 mother and child records (human request 2026-12-11).
/// Clinic and user always come from the token. Nurses write; clinic admins read; a mother reads her own book and records her
/// child's milestones. Staff pick every colour code and status tick: nothing here derives or sets one.
/// Audit detail holds field or section names only, never a value.
/// </summary>
public class RecordService(AppDbContext db, PatientRepository patients)
{
    // ---------- shared reads ----------
    public async Task<DateOnly> ClinicTodayAsync(Guid clinicId)
    {
        var tzId = await db.Clinics.AsNoTracking().Where(c => c.Id == clinicId).Select(c => c.Timezone).FirstOrDefaultAsync() ?? "Asia/Kuala_Lumpur";
        TimeZoneInfo tz;
        try { tz = TimeZoneInfo.FindSystemTimeZoneById(tzId); } catch (Exception) { tz = TimeZoneInfo.CreateCustomTimeZone("kl", TimeSpan.FromHours(8), "KL", "KL"); }
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz));
    }

    private async Task<BookDto?> BookForAsync(Guid clinicId, Guid patientId)
    {
        if (await patients.GetAsync(clinicId, patientId) is not { } p) return null;
        var pregs = await db.Pregnancies.AsNoTracking().Where(x => x.ClinicId == clinicId && x.PatientId == patientId)
            .OrderByDescending(x => x.CreatedAt).ToListAsync();
        var list = new List<PregnancyDto>();
        foreach (var x in pregs) list.Add(await PregnancyDtoAsync(x));
        var kids = await db.Children.AsNoTracking().Where(c => c.ClinicId == clinicId && c.MotherPatientId == patientId)
            .OrderBy(c => c.DateOfBirth).Select(c => new ChildSummaryDto(c.Id, c.DisplayName, c.Sex, c.DateOfBirth)).ToListAsync();
        return new BookDto(p.Id, p.DisplayName, list, kids);
    }

    private async Task<PregnancyDto> PregnancyDtoAsync(Pregnancy x)
    {
        var visits = await db.AntenatalVisits.AsNoTracking().Where(v => v.PregnancyId == x.Id)
            .OrderBy(v => v.VisitDate).ThenBy(v => v.CreatedAt).ToListAsync();
        var colours = await db.ColourCodeChanges.AsNoTracking().Where(c => c.PregnancyId == x.Id).OrderBy(c => c.CreatedAt).ToListAsync();
        return new PregnancyDto(x.Id, x.PatientId, x.Status, x.RegistrationNo, x.Lnmp, x.LnmpUncertain, x.Edd, x.Redd, x.Gravida, x.ParaBirths,
            x.ParaLosses, x.HeightCm, x.PrePregnancyWeightKg, x.BookingWeightKg, x.Colour, x.ColourPhase,
            RecordRules.Read<MotherRecordDoc>(x.Record) ?? new MotherRecordDoc(), x.Version, x.CreatedAt, x.UpdatedAt,
            visits.Select(VisitDto.From).ToList(), colours.Select(ColourDto.From).ToList());
    }

    private async Task<ChildDto> ChildDtoAsync(Child c)
    {
        var m = await db.ChildMeasurements.AsNoTracking().Where(x => x.ChildId == c.Id).OrderBy(x => x.MeasuredOn).ThenBy(x => x.CreatedAt)
            .Select(x => new MeasurementDto(x.Id, x.MeasuredOn, x.WeightKg, x.LengthCm, x.Standing, x.HeadCm, x.WeightStatus, x.LengthStatus, x.BmiStatus))
            .ToListAsync();
        var i = await db.ChildImmunisations.AsNoTracking().Where(x => x.ChildId == c.Id).OrderBy(x => x.GivenOn)
            .Select(x => new ImmunisationDto(x.Id, x.VaccineCode, x.GivenOn, x.BatchNo)).ToListAsync();
        var ms = await db.ChildMilestones.AsNoTracking().Where(x => x.ChildId == c.Id).OrderBy(x => x.AchievedOn)
            .Select(x => new MilestoneDto(x.ItemCode, x.AchievedOn)).ToListAsync();
        return new ChildDto(c.Id, c.MotherPatientId, c.PregnancyId, c.DisplayName, c.Sex, c.DateOfBirth, c.Region,
            RecordRules.Read<ChildRecordDoc>(c.Record) ?? new ChildRecordDoc(), c.Version, m, i, ms);
    }

    private Task<Guid?> StaffIdAsync(Guid userId) =>
        db.UserAccounts.AsNoTracking().Where(a => a.Id == userId).Select(a => a.StaffId).FirstOrDefaultAsync();

    private Task<Guid?> PatientIdAsync(Guid userId) =>
        db.UserAccounts.AsNoTracking().Where(a => a.Id == userId).Select(a => a.PatientId).FirstOrDefaultAsync();

    private static Outcome<T> Invalid<T>(RecordRules.Error e) => Outcome<T>.Fail(400, e.Code, e.Message);
    private static Outcome<T> NotFound<T>() => Outcome<T>.Fail(404, "not_found", "Not found.");
    private static Outcome<T> Stale<T>() => Outcome<T>.Fail(409, "stale", "Someone else changed this record. Reload it and try again.");
    private static Outcome<T> Closed<T>() => Outcome<T>.Fail(409, "closed", "This pregnancy record is closed.");
    private static Outcome<T> NoStaff<T>() => Outcome<T>.Fail(403, "not_staff", "This account is not linked to a staff member.");

    private static bool IsUniqueViolation(DbUpdateException e) => e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    // ---------- staff: mother book ----------
    public Task<BookDto?> StaffBookAsync(Guid clinicId, Guid patientId) => BookForAsync(clinicId, patientId);

    public async Task<Outcome<PregnancyDto>> GetPregnancyAsync(Guid clinicId, Guid id) =>
        await db.Pregnancies.AsNoTracking().FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == id) is { } p
            ? new(await PregnancyDtoAsync(p)) : NotFound<PregnancyDto>();

    public async Task<Outcome<PregnancyDto>> CreatePregnancyAsync(Guid clinicId, Guid userId, Guid patientId, PregnancyRequest r, IPAddress? ip)
    {
        if (await patients.GetAsync(clinicId, patientId) is null) return NotFound<PregnancyDto>();
        if (await StaffIdAsync(userId) is not { } staffId) return NoStaff<PregnancyDto>();
        if (RecordRules.Pregnancy(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<PregnancyDto>(e);
        if (await db.Pregnancies.AnyAsync(x => x.ClinicId == clinicId && x.PatientId == patientId && x.Status == PregnancyStatus.Open))
            return Outcome<PregnancyDto>.Fail(409, "open_pregnancy", "This mother already has an open pregnancy record.");

        var p = new Pregnancy { ClinicId = clinicId, PatientId = patientId, CreatedBy = staffId };
        var changed = Apply(p, r);
        db.Pregnancies.Add(p);
        Audit.Add(db, userId, clinicId, "pregnancy_create", "pregnancy", p.Id, ip, new { fields = changed });
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            return Outcome<PregnancyDto>.Fail(409, "open_pregnancy", "This mother already has an open pregnancy record.");
        }
        return new(await PregnancyDtoAsync(p), 201);
    }

    public async Task<Outcome<PregnancyDto>> UpdatePregnancyAsync(Guid clinicId, Guid userId, Guid id, PregnancyRequest r, IPAddress? ip)
    {
        if (await db.Pregnancies.FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == id) is not { } p) return NotFound<PregnancyDto>();
        if (r.Version != p.Version) return Stale<PregnancyDto>();
        if (p.Status == PregnancyStatus.Closed) return Closed<PregnancyDto>();
        if (RecordRules.Pregnancy(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<PregnancyDto>(e);

        var changed = Apply(p, r);
        if (r.Close == true) { p.Status = PregnancyStatus.Closed; changed.Add("status"); }
        if (changed.Count > 0)
        {
            p.Version++;
            p.UpdatedAt = DateTimeOffset.UtcNow;
            Audit.Add(db, userId, clinicId, r.Close == true ? "pregnancy_close" : "pregnancy_update", "pregnancy", p.Id, ip, new { fields = changed });
            await db.SaveChangesAsync();
        }
        return new(await PregnancyDtoAsync(p));
    }

    /// <summary>Copies the whole editable header (null clears a field) and, when sent, the whole record document. Returns the names that changed.</summary>
    private static List<string> Apply(Pregnancy p, PregnancyRequest r)
    {
        var changed = new List<string>();
        void Set<T>(string name, T current, T next, Action<T> write)
        {
            if (EqualityComparer<T>.Default.Equals(current, next)) return;
            write(next);
            changed.Add(name);
        }
        Set("registrationNo", p.RegistrationNo, RecordRules.Clean(r.RegistrationNo), v => p.RegistrationNo = v);
        Set("lnmp", p.Lnmp, r.Lnmp, v => p.Lnmp = v);
        Set("lnmpUncertain", p.LnmpUncertain, r.LnmpUncertain ?? false, v => p.LnmpUncertain = v);
        Set("edd", p.Edd, r.Edd, v => p.Edd = v);
        Set("redd", p.Redd, r.Redd, v => p.Redd = v);
        Set("gravida", p.Gravida, r.Gravida, v => p.Gravida = v);
        Set("paraBirths", p.ParaBirths, r.ParaBirths, v => p.ParaBirths = v);
        Set("paraLosses", p.ParaLosses, r.ParaLosses, v => p.ParaLosses = v);
        Set("heightCm", p.HeightCm, r.HeightCm, v => p.HeightCm = v);
        Set("prePregnancyWeightKg", p.PrePregnancyWeightKg, r.PrePregnancyWeightKg, v => p.PrePregnancyWeightKg = v);
        Set("bookingWeightKg", p.BookingWeightKg, r.BookingWeightKg, v => p.BookingWeightKg = v);
        if (r.Record is { } doc)
        {
            var before = RecordRules.Read<MotherRecordDoc>(p.Record) ?? new MotherRecordDoc();
            var json = RecordRules.Serialize(doc);
            if (json != RecordRules.Serialize(before))
            {
                p.Record = json;
                changed.AddRange(Sections(before, doc));
            }
        }
        return changed;
    }

    private static IEnumerable<string> Sections(MotherRecordDoc a, MotherRecordDoc b)
    {
        string J(object? o) => RecordRules.Serialize(o);
        if (J(a.PreviousPregnancies) != J(b.PreviousPregnancies)) yield return "previousPregnancies";
        if (J(a.History) != J(b.History)) yield return "history";
        if (J(a.Tetanus) != J(b.Tetanus)) yield return "tetanus";
        if (J(a.BloodTests) != J(b.BloodTests)) yield return "bloodTests";
        if (J(a.Ogtt) != J(b.Ogtt)) yield return "ogtt";
        if (J(a.Ultrasound) != J(b.Ultrasound)) yield return "ultrasound";
        if (a.PreferredDeliveryPlace != b.PreferredDeliveryPlace) yield return "preferredDeliveryPlace";
    }

    private async Task<Pregnancy?> OpenPregnancyAsync(Guid clinicId, Guid id) =>
        await db.Pregnancies.FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == id);

    public async Task<Outcome<VisitDto>> AddVisitAsync(Guid clinicId, Guid userId, Guid pregnancyId, VisitRequest r, IPAddress? ip)
    {
        if (await OpenPregnancyAsync(clinicId, pregnancyId) is not { } p) return NotFound<VisitDto>();
        if (p.Status == PregnancyStatus.Closed) return Closed<VisitDto>();
        if (await StaffIdAsync(userId) is not { } staffId) return NoStaff<VisitDto>();
        if (RecordRules.Visit(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<VisitDto>(e);
        var v = new AntenatalVisit { ClinicId = clinicId, PregnancyId = p.Id, StaffId = staffId };
        Copy(v, r);
        db.AntenatalVisits.Add(v);
        Audit.Add(db, userId, clinicId, "visit_create", "antenatal_visit", v.Id, ip);
        await db.SaveChangesAsync();
        return new(VisitDto.From(v), 201);
    }

    public async Task<Outcome<VisitDto>> UpdateVisitAsync(Guid clinicId, Guid userId, Guid id, VisitRequest r, IPAddress? ip)
    {
        if (await db.AntenatalVisits.FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == id) is not { } v) return NotFound<VisitDto>();
        if (await db.Pregnancies.AsNoTracking().Where(x => x.Id == v.PregnancyId).Select(x => x.Status).FirstAsync() == PregnancyStatus.Closed)
            return Closed<VisitDto>();
        if (RecordRules.Visit(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<VisitDto>(e);
        Copy(v, r);
        v.UpdatedAt = DateTimeOffset.UtcNow;
        Audit.Add(db, userId, clinicId, "visit_update", "antenatal_visit", v.Id, ip);
        await db.SaveChangesAsync();
        return new(VisitDto.From(v));
    }

    private static void Copy(AntenatalVisit v, VisitRequest r)
    {
        v.VisitDate = r.VisitDate!.Value;
        v.Place = r.Place ?? "K";
        v.GestationWeeks = r.GestationWeeks;
        v.WeightKg = r.WeightKg;
        v.BpSystolic = r.BpSystolic;
        v.BpDiastolic = r.BpDiastolic;
        v.Pulse = r.Pulse;
        v.Oedema = r.Oedema;
        v.UrineProtein = r.UrineProtein;
        v.UrineSugar = r.UrineSugar;
        v.HbGdl = r.HbGdl;
        v.FundalHeightCm = r.FundalHeightCm;
        v.Presentation = r.Presentation;
        v.FetalHeartRate = r.FetalHeartRate;
        v.FetalMovement = r.FetalMovement;
        v.Notes = RecordRules.Clean(r.Notes);
        v.NextAppointment = r.NextAppointment;
    }

    /// <summary>A nurse puts a colour sticker on the book. The chosen colour is stored as given; the system never works one out.</summary>
    public async Task<Outcome<PregnancyDto>> SetColourAsync(Guid clinicId, Guid userId, Guid pregnancyId, ColourRequest r, IPAddress? ip)
    {
        if (await OpenPregnancyAsync(clinicId, pregnancyId) is not { } p) return NotFound<PregnancyDto>();
        if (p.Status == PregnancyStatus.Closed) return Closed<PregnancyDto>();
        if (await StaffIdAsync(userId) is not { } staffId) return NoStaff<PregnancyDto>();
        if (RecordRules.Colour(r) is { } e) return Invalid<PregnancyDto>(e);
        var factors = (r.Factors ?? []).Distinct().ToList();
        var c = new ColourCodeChange
        {
            ClinicId = clinicId, PregnancyId = p.Id, StaffId = staffId, Phase = r.Phase!, Colour = r.Colour!,
            Factors = JsonSerializer.Serialize(factors), Note = RecordRules.Clean(r.Note),
        };
        db.ColourCodeChanges.Add(c);
        p.Colour = c.Colour;
        p.ColourPhase = c.Phase;
        p.Version++;
        p.UpdatedAt = DateTimeOffset.UtcNow;
        Audit.Add(db, userId, clinicId, "colour_set", "pregnancy", p.Id, ip, new { phase = c.Phase });
        await db.SaveChangesAsync();
        return new(await PregnancyDtoAsync(p), 201);
    }

    // ---------- staff: child record ----------
    public async Task<Outcome<ChildDto>> GetChildAsync(Guid clinicId, Guid id) =>
        await db.Children.AsNoTracking().FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == id) is { } c
            ? new(await ChildDtoAsync(c)) : NotFound<ChildDto>();

    public async Task<Outcome<ChildDto>> CreateChildAsync(Guid clinicId, Guid userId, Guid motherPatientId, ChildRequest r, IPAddress? ip)
    {
        if (await patients.GetAsync(clinicId, motherPatientId) is null) return NotFound<ChildDto>();
        if (await StaffIdAsync(userId) is not { } staffId) return NoStaff<ChildDto>();
        if (RecordRules.Child(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<ChildDto>(e);
        if (r.PregnancyId is { } pid && !await db.Pregnancies.AnyAsync(x => x.ClinicId == clinicId && x.Id == pid && x.PatientId == motherPatientId))
            return Outcome<ChildDto>.Fail(400, "invalid_pregnancyId", "pregnancyId: not this mother's pregnancy");
        var c = new Child
        {
            ClinicId = clinicId, MotherPatientId = motherPatientId, PregnancyId = r.PregnancyId, CreatedBy = staffId,
            DisplayName = r.DisplayName!.Trim(), Sex = r.Sex!, DateOfBirth = r.DateOfBirth!.Value, Region = r.Region ?? "peninsular",
            Record = RecordRules.Serialize(r.Record ?? new ChildRecordDoc()),
        };
        db.Children.Add(c);
        Audit.Add(db, userId, clinicId, "child_create", "child", c.Id, ip);
        await db.SaveChangesAsync();
        return new(await ChildDtoAsync(c), 201);
    }

    public async Task<Outcome<ChildDto>> UpdateChildAsync(Guid clinicId, Guid userId, Guid id, ChildRequest r, IPAddress? ip)
    {
        if (await db.Children.FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == id) is not { } c) return NotFound<ChildDto>();
        if (r.Version != c.Version) return Stale<ChildDto>();
        if (RecordRules.Child(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<ChildDto>(e);
        var changed = new List<string>();
        if (c.DisplayName != r.DisplayName!.Trim()) { c.DisplayName = r.DisplayName.Trim(); changed.Add("displayName"); }
        if (c.Sex != r.Sex) { c.Sex = r.Sex!; changed.Add("sex"); }
        if (c.DateOfBirth != r.DateOfBirth) { c.DateOfBirth = r.DateOfBirth!.Value; changed.Add("dateOfBirth"); }
        if (r.Region is { } region && c.Region != region) { c.Region = region; changed.Add("region"); }
        if (r.Record is { } doc)
        {
            var before = RecordRules.Read<ChildRecordDoc>(c.Record) ?? new ChildRecordDoc();
            if (RecordRules.Serialize(before.Birth) != RecordRules.Serialize(doc.Birth)) changed.Add("birth");
            if (RecordRules.Serialize(before.Screening) != RecordRules.Serialize(doc.Screening)) changed.Add("screening");
            c.Record = RecordRules.Serialize(doc);
        }
        if (changed.Count > 0)
        {
            c.Version++;
            c.UpdatedAt = DateTimeOffset.UtcNow;
            Audit.Add(db, userId, clinicId, "child_update", "child", c.Id, ip, new { fields = changed });
            await db.SaveChangesAsync();
        }
        return new(await ChildDtoAsync(c));
    }

    public async Task<Outcome<MeasurementDto>> AddMeasurementAsync(Guid clinicId, Guid userId, Guid childId, MeasurementRequest r, IPAddress? ip)
    {
        if (!await db.Children.AnyAsync(x => x.ClinicId == clinicId && x.Id == childId)) return NotFound<MeasurementDto>();
        if (await StaffIdAsync(userId) is not { } staffId) return NoStaff<MeasurementDto>();
        if (RecordRules.Measurement(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<MeasurementDto>(e);
        var m = new ChildMeasurement
        {
            ClinicId = clinicId, ChildId = childId, StaffId = staffId, MeasuredOn = r.MeasuredOn!.Value, WeightKg = r.WeightKg,
            LengthCm = r.LengthCm, Standing = r.Standing ?? false, HeadCm = r.HeadCm,
            WeightStatus = r.WeightStatus, LengthStatus = r.LengthStatus, BmiStatus = r.BmiStatus,
        };
        db.ChildMeasurements.Add(m);
        Audit.Add(db, userId, clinicId, "measurement_create", "child_measurement", m.Id, ip);
        await db.SaveChangesAsync();
        return new(new MeasurementDto(m.Id, m.MeasuredOn, m.WeightKg, m.LengthCm, m.Standing, m.HeadCm, m.WeightStatus, m.LengthStatus, m.BmiStatus), 201);
    }

    public async Task<Outcome<ImmunisationDto>> AddImmunisationAsync(Guid clinicId, Guid userId, Guid childId, ImmunisationRequest r, IPAddress? ip)
    {
        if (!await db.Children.AnyAsync(x => x.ClinicId == clinicId && x.Id == childId)) return NotFound<ImmunisationDto>();
        if (await StaffIdAsync(userId) is not { } staffId) return NoStaff<ImmunisationDto>();
        if (RecordRules.Immunisation(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<ImmunisationDto>(e);
        if (await db.ChildImmunisations.AnyAsync(x => x.ChildId == childId && x.VaccineCode == r.VaccineCode))
            return Outcome<ImmunisationDto>.Fail(409, "already_recorded", "This dose is already recorded. Edit it instead.");
        var i = new ChildImmunisation
        {
            ClinicId = clinicId, ChildId = childId, StaffId = staffId, VaccineCode = r.VaccineCode!, GivenOn = r.GivenOn!.Value,
            BatchNo = RecordRules.Clean(r.BatchNo),
        };
        db.ChildImmunisations.Add(i);
        Audit.Add(db, userId, clinicId, "immunisation_create", "child_immunisation", i.Id, ip);
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            return Outcome<ImmunisationDto>.Fail(409, "already_recorded", "This dose is already recorded. Edit it instead.");
        }
        return new(new ImmunisationDto(i.Id, i.VaccineCode, i.GivenOn, i.BatchNo), 201);
    }

    public async Task<Outcome<ImmunisationDto>> UpdateImmunisationAsync(Guid clinicId, Guid userId, Guid id, ImmunisationRequest r, IPAddress? ip)
    {
        if (await db.ChildImmunisations.FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == id) is not { } i) return NotFound<ImmunisationDto>();
        if (RecordRules.Immunisation(r with { VaccineCode = i.VaccineCode }, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<ImmunisationDto>(e);
        i.GivenOn = r.GivenOn!.Value;
        i.BatchNo = RecordRules.Clean(r.BatchNo);
        i.UpdatedAt = DateTimeOffset.UtcNow;
        Audit.Add(db, userId, clinicId, "immunisation_update", "child_immunisation", i.Id, ip);
        await db.SaveChangesAsync();
        return new(new ImmunisationDto(i.Id, i.VaccineCode, i.GivenOn, i.BatchNo));
    }

    // ---------- mother: own book (reads are not audited, as in S4) ----------
    public async Task<BookDto?> MyBookAsync(Guid clinicId, Guid userId) =>
        await PatientIdAsync(userId) is { } pid ? await BookForAsync(clinicId, pid) : null;

    public async Task<Outcome<ChildDto>> MyChildAsync(Guid clinicId, Guid userId, Guid childId)
    {
        if (await PatientIdAsync(userId) is not { } pid) return NotFound<ChildDto>();
        return await db.Children.AsNoTracking().FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == childId && x.MotherPatientId == pid) is { } c
            ? new(await ChildDtoAsync(c)) : NotFound<ChildDto>();
    }

    /// <summary>The parent fills the date a milestone was reached. Sending the same item again changes its date.</summary>
    public async Task<Outcome<MilestoneDto>> RecordMilestoneAsync(Guid clinicId, Guid userId, Guid childId, MilestoneRequest r, IPAddress? ip)
    {
        if (await PatientIdAsync(userId) is not { } pid) return NotFound<MilestoneDto>();
        if (await db.Children.AsNoTracking().FirstOrDefaultAsync(x => x.ClinicId == clinicId && x.Id == childId && x.MotherPatientId == pid) is not { } c)
            return NotFound<MilestoneDto>();
        if (RecordRules.Milestone(r, await ClinicTodayAsync(clinicId)) is { } e) return Invalid<MilestoneDto>(e);
        if (r.AchievedOn < c.DateOfBirth) return Outcome<MilestoneDto>.Fail(400, "invalid_achievedOn", "achievedOn: before the date of birth");

        var m = await db.ChildMilestones.FirstOrDefaultAsync(x => x.ChildId == childId && x.ItemCode == r.ItemCode);
        if (m is null)
        {
            m = new ChildMilestone { ClinicId = clinicId, ChildId = childId, ItemCode = r.ItemCode!, AchievedOn = r.AchievedOn!.Value, RecordedBy = userId };
            db.ChildMilestones.Add(m);
        }
        else
        {
            m.AchievedOn = r.AchievedOn!.Value;
            m.RecordedBy = userId;
            m.UpdatedAt = DateTimeOffset.UtcNow;
        }
        Audit.Add(db, userId, clinicId, "milestone_record", "child_milestone", m.Id, ip);
        await db.SaveChangesAsync();
        return new(new MilestoneDto(m.ItemCode, m.AchievedOn));
    }
}
