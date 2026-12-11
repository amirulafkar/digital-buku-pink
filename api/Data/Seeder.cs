using Data.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Data;

public record SeedResult(Dictionary<string, string> ActivationCodesByPhone, bool AlreadySeeded);

/// <summary>Fictional demo data only. Run as the owner role. Passwords are supplied by the caller (env), never stored in code.</summary>
public static class Seeder
{
    public const string ClinicCode = "KK-DEMO-1";

    public static async Task<SeedResult> SeedAsync(AppDbContext db, string staffPassword, string codePepper)
    {
        var s1Done = await db.Clinics.AnyAsync(c => c.Code == ClinicCode);
        if (s1Done)
        {
            var s2Added = await SeedS2Async(db, staffPassword);
            var r1Added = await SeedR1Async(db);
            return new SeedResult([], !s2Added && !r1Added);
        }

        var hasher = new PasswordHasher<UserAccount>();
        var clinic = new Clinic { Code = ClinicCode, Name = "KK Demo Satu" };
        db.Clinics.Add(clinic);
        await db.SaveChangesAsync();

        foreach (var n in new[] { "Bilik 1", "Bilik 2", "Bilik 3" })
            db.Rooms.Add(new Room { ClinicId = clinic.Id, Name = n });

        var aini = new Staff { ClinicId = clinic.Id, DisplayName = "Aini (demo)", Role = Roles.Nurse };
        var faridah = new Staff { ClinicId = clinic.Id, DisplayName = "Faridah (demo)", Role = Roles.ClinicAdmin };
        db.Staff.AddRange(aini, faridah);
        await db.SaveChangesAsync();
        foreach (var (s, u) in new[] { (aini, "aini.demo"), (faridah, "faridah.demo") })
        {
            var acc = new UserAccount { StaffId = s.Id, Username = u, Status = AccountStatus.Active };
            acc.PasswordHash = hasher.HashPassword(acc, staffPassword);
            db.UserAccounts.Add(acc);
        }

        var patients = new[]
        {
            new Patient { ClinicId = clinic.Id, DisplayName = "Siti (demo)", Phone = "0100000001", Language = "ms" },
            new Patient { ClinicId = clinic.Id, DisplayName = "Dewi (demo)", Phone = "0100000002", Language = "en" },
            new Patient { ClinicId = clinic.Id, DisplayName = "Mei Ling (demo)", Phone = "0100000003", Language = "en" },
            new Patient { ClinicId = clinic.Id, DisplayName = "Priya (demo)", Phone = "0100000004", Language = "ms" },
        };
        db.Patients.AddRange(patients);
        await db.SaveChangesAsync();

        var codes = new Dictionary<string, string>();
        var today = DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(8)).Date; // Asia/Kuala_Lumpur, no DST
        var slot = 9;
        foreach (var p in patients)
        {
            db.UserAccounts.Add(new UserAccount { PatientId = p.Id, Status = AccountStatus.Pending });
            db.Appointments.Add(new Appointment
            {
                ClinicId = clinic.Id, PatientId = p.Id, VisitType = "routine",
                ScheduledAt = new DateTimeOffset(today.AddHours(slot++), TimeSpan.FromHours(8)).ToUniversalTime(),
            });
            var code = Crypto.NewActivationCode();
            codes[p.Phone] = code;
            db.ActivationCodes.Add(new ActivationCode
            {
                PatientId = p.Id, IssuedBy = faridah.Id, CodeHash = Crypto.HashCode(code, codePepper),
                ExpiresAt = DateTimeOffset.UtcNow.AddDays(7),
            });
        }
        await db.SaveChangesAsync();
        await SeedS2Async(db, staffPassword);
        await SeedR1Async(db);
        return new SeedResult(codes, false);
    }

    /// <summary>S2 additions: a second clinic and Nadia (no appointment). No queue or QR rows.</summary>
    private static async Task<bool> SeedS2Async(AppDbContext db, string staffPassword)
    {
        if (await db.Clinics.AnyAsync(c => c.Code == "KK-DEMO-2")) return false;
        var c2 = new Clinic { Code = "KK-DEMO-2", Name = "KK Demo Dua" };
        db.Clinics.Add(c2);
        await db.SaveChangesAsync();
        db.Patients.Add(new Patient { ClinicId = c2.Id, DisplayName = "Nadia (demo)", Phone = "0100000005", Language = "ms" });
        // A nurse for the second clinic, so a mother from another clinic can be activated in demos and tests.
        var rina = new Staff { ClinicId = c2.Id, DisplayName = "Rina (demo)", Role = Roles.Nurse };
        db.Staff.Add(rina);
        await db.SaveChangesAsync();
        var acc = new UserAccount { StaffId = rina.Id, Username = "rina.demo", Status = AccountStatus.Active };
        acc.PasswordHash = new PasswordHasher<UserAccount>().HashPassword(acc, staffPassword);
        db.UserAccounts.Add(acc);
        await db.SaveChangesAsync();
        return true;
    }
    /// <summary>
    /// R1 additions (human request 2026-12-11): an open pregnancy record for Siti with three visits and a colour code,
    /// and a baby girl for Dewi with birth details, two measurements and her first doses. Every value is invented for the demo.
    /// </summary>
    private static async Task<bool> SeedR1Async(AppDbContext db)
    {
        var clinic = await db.Clinics.FirstAsync(c => c.Code == ClinicCode);
        if (await db.Pregnancies.AnyAsync(x => x.ClinicId == clinic.Id)) return false;
        var nurse = await db.Staff.FirstAsync(x => x.ClinicId == clinic.Id && x.Role == Roles.Nurse);
        var siti = await db.Patients.FirstAsync(x => x.ClinicId == clinic.Id && x.DisplayName == "Siti (demo)");
        var dewi = await db.Patients.FirstAsync(x => x.ClinicId == clinic.Id && x.DisplayName == "Dewi (demo)");
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));

        var lnmp = today.AddDays(-7 * 20);
        var preg = new Pregnancy
        {
            ClinicId = clinic.Id, PatientId = siti.Id, CreatedBy = nurse.Id, RegistrationNo = "DEMO-0001",
            Lnmp = lnmp, Edd = lnmp.AddDays(280), Gravida = 2, ParaBirths = 1, ParaLosses = 0,
            HeightCm = 156.0m, PrePregnancyWeightKg = 54.0m, BookingWeightKg = 55.2m, Colour = "green", ColourPhase = "antenatal",
            Record = """{"previousPregnancies":[{"year":2023,"outcome":"live_birth","gestationWeeks":39,"deliveryType":"spontaneous","place":"Hospital (demo)","sex":"P","birthWeightKg":3.1}],"history":{"menstrualDays":5,"cycleDays":28,"familyPlanning":{"used":false},"smokingMother":false,"smokingHusband":false,"conditions":[],"familyConditions":["diabetes"],"tbCough2Weeks":false},"tetanus":[{"dose":"booster","date":"%TT%"}],"bloodTests":{"bloodGroup":"O","rhesus":"positive"}}""".Replace("%TT%", today.AddDays(-7 * 10).ToString("yyyy-MM-dd")),
        };
        db.Pregnancies.Add(preg);
        await db.SaveChangesAsync();
        var weeks = new[] { 8, 14, 20 };
        decimal weight = 55.2m;
        foreach (var w in weeks)
        {
            db.AntenatalVisits.Add(new AntenatalVisit
            {
                ClinicId = clinic.Id, PregnancyId = preg.Id, StaffId = nurse.Id, VisitDate = lnmp.AddDays(7 * w), Place = "K",
                GestationWeeks = w, WeightKg = weight, BpSystolic = 110, BpDiastolic = 70, UrineProtein = "nil", UrineSugar = "nil",
                HbGdl = w == 8 ? 11.8m : null, FundalHeightCm = w >= 20 ? 20 : null, FetalHeartRate = w >= 14 ? 145 : null,
                NextAppointment = w == 20 ? today.AddDays(28) : null,
            });
            weight += 1.4m;
        }
        db.ColourCodeChanges.Add(new ColourCodeChange
        {
            ClinicId = clinic.Id, PregnancyId = preg.Id, StaffId = nurse.Id, Phase = "antenatal", Colour = "green", Factors = """["an_green_01"]""",
        });

        var dob = today.AddDays(-75);
        var baby = new Child
        {
            ClinicId = clinic.Id, MotherPatientId = dewi.Id, CreatedBy = nurse.Id, DisplayName = "Baby Aisyah (demo)", Sex = "P",
            DateOfBirth = dob, Region = "peninsular",
            Record = """{"birth":{"time":"08:40","placeType":"hospital","gestationWeeks":39,"birthType":"normal","plurality":"single","apgar1":8,"apgar5":9,"birthWeightKg":3.05,"lengthCm":49.0,"headCm":34.0,"motherBloodGroup":"A","motherRhesus":"positive","vitaminK":true},"screening":{"g6pd":"normal","hearing":[{"test":"oae","left":"pass","right":"pass"}]}}""",
        };
        db.Children.Add(baby);
        await db.SaveChangesAsync();
        db.ChildMeasurements.AddRange(
            new ChildMeasurement { ClinicId = clinic.Id, ChildId = baby.Id, StaffId = nurse.Id, MeasuredOn = dob, WeightKg = 3.05m, LengthCm = 49.0m, HeadCm = 34.0m },
            new ChildMeasurement { ClinicId = clinic.Id, ChildId = baby.Id, StaffId = nurse.Id, MeasuredOn = dob.AddDays(60), WeightKg = 5.1m, LengthCm = 57.5m, HeadCm = 38.5m, WeightStatus = "normal", LengthStatus = "normal" });
        foreach (var (code, days) in new[] { ("bcg", 0), ("hepb1", 0), ("hexa1", 61) })
            db.ChildImmunisations.Add(new ChildImmunisation { ClinicId = clinic.Id, ChildId = baby.Id, StaffId = nurse.Id, VaccineCode = code, GivenOn = dob.AddDays(days), BatchNo = "DEMO-B1" });
        await db.SaveChangesAsync();
        return true;
    }
}
