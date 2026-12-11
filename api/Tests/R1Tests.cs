using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Data;
using Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Tests;

/// <summary>R1 mother and child records (human request 2026-12-11).</summary>
[Collection("db")]
public class R1Tests(DbFixture fx)
{
    const string Pw = "Correct-horse-1";
    static readonly JsonSerializerOptions J = new(JsonSerializerDefaults.Web);
    record Tok(string AccessToken, string RefreshToken, int ExpiresIn, string Role);

    async Task<HttpClient> As(string identifier)
    {
        var c = fx.Factory.CreateClient();
        var r = await c.PostAsJsonAsync("/api/v1/auth/login", new { identifier, password = Pw });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var t = (await r.Content.ReadFromJsonAsync<Tok>(J))!;
        c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", t.AccessToken);
        return c;
    }

    Task<HttpClient> Nurse(Guid? clinic = null) => fx.CreateStaffAsync(clinic ?? fx.ClinicA, Roles.Nurse, Pw).ContinueWith(t => As(t.Result)).Unwrap();

    async Task<(HttpClient C, DbFixture.TestPatient P)> Mother()
    {
        var p = await fx.CreatePatientAsync(fx.ClinicA, active: true, password: Pw);
        return (await As(p.Phone), p);
    }

    static async Task<JsonElement> Json(HttpResponseMessage r) => JsonDocument.Parse(await r.Content.ReadAsStringAsync()).RootElement;

    static HttpRequestMessage Patch(string url, object body) => new(HttpMethod.Patch, url) { Content = JsonContent.Create(body) };

    static string Day(int offset) => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8)).AddDays(offset).ToString("yyyy-MM-dd");

    [Fact]
    public async Task R1_nurse_opens_a_pregnancy_adds_a_visit_and_a_colour_and_the_mother_reads_her_own_book()
    {
        var nurse = await Nurse();
        var (mother, p) = await Mother();

        var create = await nurse.PostAsJsonAsync($"/api/v1/staff/patients/{p.PatientId}/pregnancies", new
        {
            lnmp = Day(-70), edd = Day(210), gravida = 1, paraBirths = 0, paraLosses = 0, heightCm = 158.5m,
            record = new { history = new { menstrualDays = 5, cycleDays = 28, conditions = new[] { "asthma" }, unknownField = "dropped" } },
        });
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var preg = await Json(create);
        var id = preg.GetProperty("id").GetGuid();
        Assert.Equal("open", preg.GetProperty("status").GetString());
        Assert.Equal(1, preg.GetProperty("version").GetInt32());
        Assert.DoesNotContain("unknownField", preg.GetProperty("record").GetRawText());

        // One open pregnancy per mother.
        var again = await nurse.PostAsJsonAsync($"/api/v1/staff/patients/{p.PatientId}/pregnancies", new { gravida = 2 });
        Assert.Equal(HttpStatusCode.Conflict, again.StatusCode);

        var visit = await nurse.PostAsJsonAsync($"/api/v1/staff/pregnancies/{id}/visits", new
        {
            visitDate = Day(0), place = "K", gestationWeeks = 10, weightKg = 56.4m, bpSystolic = 112, bpDiastolic = 72, urineProtein = "nil",
        });
        Assert.Equal(HttpStatusCode.Created, visit.StatusCode);

        var colour = await nurse.PostAsJsonAsync($"/api/v1/staff/pregnancies/{id}/colour", new { phase = "antenatal", colour = "yellow", factors = new[] { "an_yellow_03" } });
        Assert.Equal(HttpStatusCode.Created, colour.StatusCode);
        var afterColour = await Json(colour);
        Assert.Equal("yellow", afterColour.GetProperty("colour").GetString());
        Assert.Equal(2, afterColour.GetProperty("version").GetInt32());

        // A save made with an old version is refused.
        var stale = await nurse.SendAsync(Patch($"/api/v1/staff/pregnancies/{id}", new { version = 1, gravida = 1 }));
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);

        var book = await mother.GetAsync("/api/v1/book");
        Assert.Equal(HttpStatusCode.OK, book.StatusCode);
        var b = await Json(book);
        var mine = b.GetProperty("pregnancies")[0];
        Assert.Equal(id, mine.GetProperty("id").GetGuid());
        Assert.Equal(1, mine.GetProperty("visits").GetArrayLength());
        Assert.Equal(1, mine.GetProperty("colours").GetArrayLength());

        // Audit rows name fields and sections only, never a value.
        await using var db = fx.Owner();
        var details = await db.AuditLogs.AsNoTracking().Where(a => a.EntityId == id).Select(a => a.Detail).ToListAsync();
        Assert.Contains(details, d => d != null && d.Contains("history"));
        Assert.DoesNotContain(details, d => d != null && (d.Contains("158.5") || d.Contains("asthma") || d.Contains("yellow")));
    }

    [Fact]
    public async Task R1_bad_codes_ranges_and_mismatched_colour_factors_are_refused()
    {
        var nurse = await Nurse();
        var (_, p) = await Mother();
        Assert.Equal(HttpStatusCode.BadRequest, (await nurse.PostAsJsonAsync($"/api/v1/staff/patients/{p.PatientId}/pregnancies",
            new { record = new { history = new { conditions = new[] { "not_a_condition" } } } })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await nurse.PostAsJsonAsync($"/api/v1/staff/patients/{p.PatientId}/pregnancies",
            new { lnmp = Day(5) })).StatusCode);

        var id = (await Json(await nurse.PostAsJsonAsync($"/api/v1/staff/patients/{p.PatientId}/pregnancies", new { gravida = 1 }))).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.BadRequest, (await nurse.PostAsJsonAsync($"/api/v1/staff/pregnancies/{id}/visits",
            new { visitDate = Day(0), bpSystolic = 120 })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await nurse.PostAsJsonAsync($"/api/v1/staff/pregnancies/{id}/colour",
            new { phase = "antenatal", colour = "green", factors = new[] { "an_red_01" } })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await nurse.PostAsJsonAsync($"/api/v1/staff/pregnancies/{id}/colour",
            new { phase = "postnatal", colour = "white" })).StatusCode);
    }

    [Fact]
    public async Task R1_records_are_clinic_scoped_admins_read_only_and_mothers_kept_off_staff_routes()
    {
        var (mother, p) = await Mother();
        var nurseA = await Nurse();
        var id = (await Json(await nurseA.PostAsJsonAsync($"/api/v1/staff/patients/{p.PatientId}/pregnancies", new { gravida = 1 }))).GetProperty("id").GetGuid();

        var nurseB = await Nurse(fx.ClinicB);
        Assert.Equal(HttpStatusCode.NotFound, (await nurseB.GetAsync($"/api/v1/staff/patients/{p.PatientId}/book")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await nurseB.GetAsync($"/api/v1/staff/pregnancies/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await nurseB.PostAsJsonAsync($"/api/v1/staff/pregnancies/{id}/visits", new { visitDate = Day(0) })).StatusCode);

        var admin = await As(await fx.CreateStaffAsync(fx.ClinicA, Roles.ClinicAdmin, Pw));
        Assert.Equal(HttpStatusCode.OK, (await admin.GetAsync($"/api/v1/staff/patients/{p.PatientId}/book")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await admin.PostAsJsonAsync($"/api/v1/staff/pregnancies/{id}/visits", new { visitDate = Day(0) })).StatusCode);

        Assert.Equal(HttpStatusCode.Forbidden, (await mother.GetAsync($"/api/v1/staff/pregnancies/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await fx.Factory.CreateClient().GetAsync("/api/v1/book")).StatusCode);
    }

    [Fact]
    public async Task R1_child_record_measurements_doses_and_milestones_from_the_parent()
    {
        var nurse = await Nurse();
        var (mother, p) = await Mother();
        var create = await nurse.PostAsJsonAsync($"/api/v1/staff/patients/{p.PatientId}/children", new
        {
            displayName = "Baby (demo)", sex = "L", dateOfBirth = Day(-40), region = "sarawak",
            record = new { birth = new { time = "07:15", birthWeightKg = 3.2m, apgar1 = 8, apgar5 = 9 } },
        });
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var childId = (await Json(create)).GetProperty("id").GetGuid();

        Assert.Equal(HttpStatusCode.Created, (await nurse.PostAsJsonAsync($"/api/v1/staff/children/{childId}/measurements",
            new { measuredOn = Day(-1), weightKg = 4.4m, lengthCm = 54.0m, weightStatus = "normal" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await nurse.PostAsJsonAsync($"/api/v1/staff/children/{childId}/measurements",
            new { measuredOn = Day(-1) })).StatusCode);
        Assert.Equal(HttpStatusCode.Created, (await nurse.PostAsJsonAsync($"/api/v1/staff/children/{childId}/immunisations",
            new { vaccineCode = "bcg", givenOn = Day(-40) })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await nurse.PostAsJsonAsync($"/api/v1/staff/children/{childId}/immunisations",
            new { vaccineCode = "bcg", givenOn = Day(-39) })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await nurse.PostAsJsonAsync($"/api/v1/staff/children/{childId}/immunisations",
            new { vaccineCode = "made_up", givenOn = Day(-39) })).StatusCode);

        // The parent records a milestone; sending it again changes the date.
        Assert.Equal(HttpStatusCode.OK, (await mother.PostAsJsonAsync($"/api/v1/children/{childId}/milestones", new { itemCode = "smile", achievedOn = Day(-5) })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await mother.PostAsJsonAsync($"/api/v1/children/{childId}/milestones", new { itemCode = "smile", achievedOn = Day(-3) })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await mother.PostAsJsonAsync($"/api/v1/children/{childId}/milestones", new { itemCode = "smile", achievedOn = Day(-60) })).StatusCode);

        var child = await Json(await mother.GetAsync($"/api/v1/children/{childId}"));
        Assert.Equal(1, child.GetProperty("measurements").GetArrayLength());
        Assert.Equal(1, child.GetProperty("immunisations").GetArrayLength());
        Assert.Equal(Day(-3), child.GetProperty("milestones")[0].GetProperty("achievedOn").GetString());
        Assert.Equal("sarawak", child.GetProperty("region").GetString());

        // Another mother cannot read or write this child.
        var (other, _) = await Mother();
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/v1/children/{childId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync($"/api/v1/children/{childId}/milestones", new { itemCode = "smile", achievedOn = Day(-3) })).StatusCode);
    }

    [Fact]
    public async Task R1_seed_gives_Siti_a_pregnancy_and_Dewi_a_baby()
    {
        await using var db = fx.Owner();
        var siti = await db.Patients.SingleAsync(x => x.Phone == "0100000001");
        var dewi = await db.Patients.SingleAsync(x => x.Phone == "0100000002");
        Assert.True(await db.Pregnancies.AnyAsync(x => x.PatientId == siti.Id && x.Status == "open"));
        Assert.True(await db.Children.AnyAsync(x => x.MotherPatientId == dewi.Id));
        Assert.Equal(3, await db.AntenatalVisits.CountAsync(v => db.Pregnancies.Any(x => x.Id == v.PregnancyId && x.PatientId == siti.Id)));
    }
}
