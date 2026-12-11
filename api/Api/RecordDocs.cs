using System.Text.Json;
using System.Text.Json.Serialization;
using Data;

namespace Api;

// R1 (human request 2026-12-11). Shapes of the jsonb book sections and of every R1 request.
// The API owns these shapes: unknown fields are dropped, every code is checked against RecordCatalogue,
// numbers are range checked and lists are capped, so the stored document is always one the screens can show.
// Values are synthetic in this MVP; no field holds an IC number, an address or a real patient.

// ---------- mother book (KIK/1(b)/96) ----------
public record MotherRecordDoc(
    List<PreviousPregnancyDoc>? PreviousPregnancies = null, // section 2
    HistoryDoc? History = null, // section 3
    List<TetanusDoseDoc>? Tetanus = null, // section 5
    BloodTestsDoc? BloodTests = null, // section 9
    List<OgttDoc>? Ogtt = null, // section 12
    List<UltrasoundDoc>? Ultrasound = null, // section 15
    string? PreferredDeliveryPlace = null);

public record PreviousPregnancyDoc(int? Year = null, string? Outcome = null, int? GestationWeeks = null, string? DeliveryType = null,
    string? Place = null, string? Sex = null, decimal? BirthWeightKg = null, string? Complications = null, string? BabyNow = null);

public record HistoryDoc(int? MenstrualDays = null, int? CycleDays = null, FamilyPlanningDoc? FamilyPlanning = null,
    bool? SmokingMother = null, bool? SmokingHusband = null, List<string>? Conditions = null, string? ConditionsOther = null,
    List<string>? FamilyConditions = null, string? FamilyOther = null, bool? TbCough2Weeks = null);

public record FamilyPlanningDoc(bool? Used = null, string? Method = null, int? DurationMonths = null);
public record TetanusDoseDoc(string? Dose = null, DateOnly? Date = null, string? BatchNo = null, DateOnly? ExpiryDate = null);
public record BloodTestsDoc(string? BloodGroup = null, string? Rhesus = null, List<BloodTestEntryDoc>? Entries = null);
public record BloodTestEntryDoc(string? Test = null, DateOnly? Date = null, string? Result = null);
public record OgttDoc(DateOnly? Date = null, decimal? FastingMmol = null, decimal? TwoHourMmol = null);
public record UltrasoundDoc(DateOnly? Date = null, int? GestationWeeks = null, string? Findings = null);

// ---------- child record 0 to 6 years ----------
public record ChildRecordDoc(BirthDoc? Birth = null, ScreeningDoc? Screening = null);

public record BirthDoc(string? Time = null, string? PlaceType = null, int? GestationWeeks = null, string? BirthType = null,
    List<string>? Complications = null, string? Plurality = null, int? Apgar1 = null, int? Apgar5 = null, int? Apgar10 = null,
    decimal? BirthWeightKg = null, decimal? LengthCm = null, decimal? HeadCm = null, string? MotherBloodGroup = null,
    string? MotherRhesus = null, bool? VitaminK = null);

public record ScreeningDoc(string? G6pd = null, decimal? Tsh = null, decimal? T4 = null, List<HearingDoc>? Hearing = null);
public record HearingDoc(DateOnly? Date = null, string? Test = null, string? Left = null, string? Right = null);

// ---------- requests ----------
public record PregnancyRequest(
    int? Version, string? RegistrationNo, DateOnly? Lnmp, bool? LnmpUncertain, DateOnly? Edd, DateOnly? Redd,
    int? Gravida, int? ParaBirths, int? ParaLosses, decimal? HeightCm, decimal? PrePregnancyWeightKg, decimal? BookingWeightKg,
    MotherRecordDoc? Record, bool? Close);

public record VisitRequest(
    DateOnly? VisitDate, string? Place, int? GestationWeeks, decimal? WeightKg, int? BpSystolic, int? BpDiastolic, int? Pulse,
    bool? Oedema, string? UrineProtein, string? UrineSugar, decimal? HbGdl, int? FundalHeightCm, string? Presentation,
    int? FetalHeartRate, bool? FetalMovement, string? Notes, DateOnly? NextAppointment);

public record ColourRequest(string? Phase, string? Colour, List<string>? Factors, string? Note);

public record ChildRequest(int? Version, string? DisplayName, string? Sex, DateOnly? DateOfBirth, string? Region, Guid? PregnancyId, ChildRecordDoc? Record);

public record MeasurementRequest(DateOnly? MeasuredOn, decimal? WeightKg, decimal? LengthCm, bool? Standing, decimal? HeadCm,
    string? WeightStatus, string? LengthStatus, string? BmiStatus);

public record ImmunisationRequest(string? VaccineCode, DateOnly? GivenOn, string? BatchNo);

public record MilestoneRequest(string? ItemCode, DateOnly? AchievedOn);

/// <summary>Validation for R1. Each check returns null when fine, or an error code and a short English message.</summary>
public static class RecordRules
{
    public const int MaxList = 20, MaxShort = 60, MaxText = 500;

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public static string Serialize<T>(T doc) => JsonSerializer.Serialize(doc, Json);

    /// <summary>Reads a stored document; null when it is empty or cannot be read.</summary>
    public static T? Read<T>(string? json) where T : class
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try { return JsonSerializer.Deserialize<T>(json, Json); }
        catch (JsonException) { return null; }
    }

    public record Error(string Code, string Message);

    static Error? Bad(string field, string why) => new("invalid_" + field, $"{field}: {why}");

    static Error? Code(string field, string? value, IEnumerable<string> allowed) =>
        value is null || allowed.Contains(value) ? null : Bad(field, "unknown code");

    static Error? Range(string field, decimal? v, decimal min, decimal max) =>
        v is null || (v >= min && v <= max) ? null : Bad(field, $"must be from {min} to {max}");

    static Error? Range(string field, int? v, int min, int max) =>
        v is null || (v >= min && v <= max) ? null : Bad(field, $"must be from {min} to {max}");

    static Error? Text(string field, string? v, int max) =>
        v is null || v.Length <= max ? null : Bad(field, $"at most {max} characters");

    static Error? Day(string field, DateOnly? d, DateOnly today, bool futureOk = false)
    {
        if (d is null) return null;
        if (d < new DateOnly(1950, 1, 1)) return Bad(field, "date too early");
        if (!futureOk && d > today) return Bad(field, "date is in the future");
        if (d > today.AddYears(2)) return Bad(field, "date too far ahead");
        return null;
    }

    static Error? Count<T>(string field, List<T>? list) => list is null || list.Count <= MaxList ? null : Bad(field, $"at most {MaxList} entries");

    static Error? First(params Error?[] errors) => errors.FirstOrDefault(e => e is not null);

    static Error? Each<T>(List<T>? list, Func<T, Error?> check)
    {
        if (list is null) return null;
        foreach (var x in list)
            if (x is null) return new("invalid_list", "empty entry");
            else if (check(x) is { } e) return e;
        return null;
    }

    public static Error? Pregnancy(PregnancyRequest r, DateOnly today) => First(
        Text("registrationNo", r.RegistrationNo, MaxShort),
        Day("lnmp", r.Lnmp, today),
        Day("edd", r.Edd, today, futureOk: true),
        Day("redd", r.Redd, today, futureOk: true),
        Range("gravida", r.Gravida, 1, 30),
        Range("paraBirths", r.ParaBirths, 0, 30),
        Range("paraLosses", r.ParaLosses, 0, 30),
        Range("heightCm", r.HeightCm, 100m, 220m),
        Range("prePregnancyWeightKg", r.PrePregnancyWeightKg, 25m, 250m),
        Range("bookingWeightKg", r.BookingWeightKg, 25m, 250m),
        r.Record is null ? null : Mother(r.Record, today));

    public static Error? Mother(MotherRecordDoc d, DateOnly today) => First(
        Count("previousPregnancies", d.PreviousPregnancies),
        Each(d.PreviousPregnancies, p => First(
            Range("year", p.Year, 1950, today.Year),
            Code("outcome", p.Outcome, RecordCatalogue.PregnancyOutcomes),
            Range("gestationWeeks", p.GestationWeeks, 0, 45),
            Code("deliveryType", p.DeliveryType, RecordCatalogue.DeliveryTypes),
            Text("place", p.Place, MaxShort),
            Code("sex", p.Sex, RecordCatalogue.Sexes),
            Range("birthWeightKg", p.BirthWeightKg, 0.2m, 7m),
            Text("complications", p.Complications, MaxText),
            Text("babyNow", p.BabyNow, MaxShort))),
        d.History is not { } h ? null : First(
            Range("menstrualDays", h.MenstrualDays, 1, 15),
            Range("cycleDays", h.CycleDays, 10, 90),
            h.FamilyPlanning is not { } fp ? null : First(Text("method", fp.Method, MaxShort), Range("durationMonths", fp.DurationMonths, 0, 600)),
            Count("conditions", h.Conditions),
            Each(h.Conditions, c => Code("conditions", c, RecordCatalogue.MotherConditions)),
            Text("conditionsOther", h.ConditionsOther, MaxText),
            Count("familyConditions", h.FamilyConditions),
            Each(h.FamilyConditions, c => Code("familyConditions", c, RecordCatalogue.FamilyConditions)),
            Text("familyOther", h.FamilyOther, MaxText)),
        Count("tetanus", d.Tetanus),
        Each(d.Tetanus, t => First(Code("dose", t.Dose, RecordCatalogue.TetanusDoses), Day("tetanusDate", t.Date, today),
            Text("batchNo", t.BatchNo, MaxShort), Day("expiryDate", t.ExpiryDate, today, futureOk: true))),
        d.BloodTests is not { } b ? null : First(
            Code("bloodGroup", b.BloodGroup, RecordCatalogue.BloodGroups),
            Code("rhesus", b.Rhesus, RecordCatalogue.Rhesus),
            Count("bloodTests", b.Entries),
            Each(b.Entries, e => First(Code("test", e.Test, RecordCatalogue.BloodTests), Day("testDate", e.Date, today),
                Code("result", e.Result, RecordCatalogue.TestResults)))),
        Count("ogtt", d.Ogtt),
        Each(d.Ogtt, o => First(Day("ogttDate", o.Date, today), Range("fastingMmol", o.FastingMmol, 1m, 40m), Range("twoHourMmol", o.TwoHourMmol, 1m, 40m))),
        Count("ultrasound", d.Ultrasound),
        Each(d.Ultrasound, u => First(Day("ultrasoundDate", u.Date, today), Range("gestationWeeks", u.GestationWeeks, 0, 45), Text("findings", u.Findings, MaxText))),
        Text("preferredDeliveryPlace", d.PreferredDeliveryPlace, MaxShort));

    public static Error? Visit(VisitRequest r, DateOnly today) => First(
        r.VisitDate is null ? Bad("visitDate", "required") : Day("visitDate", r.VisitDate, today),
        Code("place", r.Place ?? "K", RecordCatalogue.VisitPlaces),
        Range("gestationWeeks", r.GestationWeeks, 0, 45),
        Range("weightKg", r.WeightKg, 25m, 250m),
        (r.BpSystolic is null) != (r.BpDiastolic is null) ? Bad("bp", "give both numbers or neither") : null,
        Range("bpSystolic", r.BpSystolic, 50, 260),
        Range("bpDiastolic", r.BpDiastolic, 30, 180),
        Range("pulse", r.Pulse, 30, 220),
        Code("urineProtein", r.UrineProtein, RecordCatalogue.UrineCodes),
        Code("urineSugar", r.UrineSugar, RecordCatalogue.UrineCodes),
        Range("hbGdl", r.HbGdl, 3m, 20m),
        Range("fundalHeightCm", r.FundalHeightCm, 5, 50),
        Code("presentation", r.Presentation, RecordCatalogue.Presentations),
        Range("fetalHeartRate", r.FetalHeartRate, 60, 220),
        Text("notes", r.Notes, MaxText),
        Day("nextAppointment", r.NextAppointment, today, futureOk: true));

    public static Error? Colour(ColourRequest r)
    {
        if (r.Phase is null || !RecordCatalogue.Phases.Contains(r.Phase)) return Bad("phase", "antenatal or postnatal");
        var colours = r.Phase == "postnatal" ? RecordCatalogue.PostnatalColours : RecordCatalogue.Colours;
        if (r.Colour is null || !colours.Contains(r.Colour)) return Bad("colour", "not a colour for this phase");
        return First(Count("factors", r.Factors),
            Each(r.Factors, f => RecordCatalogue.Factors.TryGetValue($"{r.Phase}:{r.Colour}", out var codes) && codes.Contains(f)
                ? null : Bad("factors", "factor does not belong to this colour")),
            Text("note", r.Note, MaxText));
    }

    public static Error? Child(ChildRequest r, DateOnly today) => First(
        string.IsNullOrWhiteSpace(r.DisplayName) ? Bad("displayName", "required") : Text("displayName", r.DisplayName.Trim(), MaxShort),
        r.Sex is null ? Bad("sex", "required") : Code("sex", r.Sex, RecordCatalogue.Sexes),
        r.DateOfBirth is null ? Bad("dateOfBirth", "required") : Day("dateOfBirth", r.DateOfBirth, today),
        r.DateOfBirth is { } dob && dob < today.AddYears(-7) ? Bad("dateOfBirth", "the record covers 0 to 6 years") : null,
        Code("region", r.Region, RecordCatalogue.Regions),
        r.Record?.Birth is not { } b ? null : First(
            b.Time is null || TimeOnly.TryParseExact(b.Time, "HH:mm", out _) ? null : Bad("time", "use HH:mm"),
            Code("placeType", b.PlaceType, RecordCatalogue.BirthPlaces),
            Range("gestationWeeks", b.GestationWeeks, 20, 45),
            Code("birthType", b.BirthType, RecordCatalogue.BirthTypes),
            Count("complications", b.Complications),
            Each(b.Complications, c => Code("complications", c, RecordCatalogue.BirthComplications)),
            Code("plurality", b.Plurality, RecordCatalogue.Plurality),
            Range("apgar1", b.Apgar1, 0, 10), Range("apgar5", b.Apgar5, 0, 10), Range("apgar10", b.Apgar10, 0, 10),
            Range("birthWeightKg", b.BirthWeightKg, 0.2m, 7m),
            Range("lengthCm", b.LengthCm, 20m, 70m),
            Range("headCm", b.HeadCm, 15m, 45m),
            Code("motherBloodGroup", b.MotherBloodGroup, RecordCatalogue.BloodGroups),
            Code("motherRhesus", b.MotherRhesus, RecordCatalogue.Rhesus)),
        r.Record?.Screening is not { } s ? null : First(
            Code("g6pd", s.G6pd, RecordCatalogue.G6pd),
            Range("tsh", s.Tsh, 0m, 500m),
            Range("t4", s.T4, 0m, 500m),
            Count("hearing", s.Hearing),
            Each(s.Hearing, x => First(Day("hearingDate", x.Date, today), Code("test", x.Test, RecordCatalogue.HearingTests),
                Code("left", x.Left, RecordCatalogue.HearingResults), Code("right", x.Right, RecordCatalogue.HearingResults)))));

    public static Error? Measurement(MeasurementRequest r, DateOnly today) => First(
        r.MeasuredOn is null ? Bad("measuredOn", "required") : Day("measuredOn", r.MeasuredOn, today),
        r.WeightKg is null && r.LengthCm is null && r.HeadCm is null ? Bad("measurement", "give a weight, length or head size") : null,
        Range("weightKg", r.WeightKg, 0.2m, 60m),
        Range("lengthCm", r.LengthCm, 20m, 150m),
        Range("headCm", r.HeadCm, 15m, 65m),
        Code("weightStatus", r.WeightStatus, RecordCatalogue.WeightStatus),
        Code("lengthStatus", r.LengthStatus, RecordCatalogue.LengthStatus),
        Code("bmiStatus", r.BmiStatus, RecordCatalogue.BmiStatus));

    public static Error? Immunisation(ImmunisationRequest r, DateOnly today) => First(
        r.VaccineCode is null || !RecordCatalogue.IsVaccine(r.VaccineCode) ? Bad("vaccineCode", "unknown vaccine") : null,
        r.GivenOn is null ? Bad("givenOn", "required") : Day("givenOn", r.GivenOn, today),
        Text("batchNo", r.BatchNo, MaxShort));

    public static Error? Milestone(MilestoneRequest r, DateOnly today) => First(
        r.ItemCode is null || !RecordCatalogue.IsMilestone(r.ItemCode) ? Bad("itemCode", "unknown milestone") : null,
        r.AchievedOn is null ? Bad("achievedOn", "required") : Day("achievedOn", r.AchievedOn, today));

    /// <summary>Blank strings become null and text is trimmed, so the stored record holds no empty values.</summary>
    public static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
