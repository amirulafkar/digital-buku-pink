namespace Data;

/// <summary>
/// R1 code lists taken from MOH Buku Pink KIK/1(b)/96 (2020), its 2020 filling guide and the child record 0 to 6 years.
/// The front ends carry the same codes with BM and EN labels (src/app/core/record-catalogue.ts in web and mobile); keep them in step.
/// </summary>
public static class RecordCatalogue
{
    public static readonly string[] Colours = ["red", "yellow", "green", "white"];
    public static readonly string[] PostnatalColours = ["red", "yellow"];
    public static readonly string[] Phases = ["antenatal", "postnatal"];
    public static readonly string[] UrineCodes = ["nil", "trace", "p1", "p2", "p3"];
    public static readonly string[] Presentations = ["cephalic", "breech", "oblique", "transverse", "palpable", "not_palpable"];
    public static readonly string[] VisitPlaces = ["K", "R"];

    // Section 3: maternal and family conditions.
    public static readonly string[] MotherConditions = ["diabetes", "asthma", "thalassaemia", "hypertension", "heart", "thyroid", "allergy", "tb", "cancer", "psychiatric", "anaemia"];
    public static readonly string[] FamilyConditions = ["diabetes", "asthma", "anaemia", "hypertension", "heart", "thalassaemia", "allergy", "tb", "psychiatric"];
    public static readonly string[] TetanusDoses = ["dose1", "dose2", "booster", "other"];
    public static readonly string[] PregnancyOutcomes = ["live_birth", "stillbirth", "miscarriage", "other"];
    public static readonly string[] DeliveryTypes = ["spontaneous", "instrumental", "caesarean"];
    public static readonly string[] Sexes = ["L", "P"];
    public static readonly string[] BloodGroups = ["A", "B", "AB", "O"];
    public static readonly string[] Rhesus = ["positive", "negative"];
    public static readonly string[] BloodTests = ["syphilis", "hiv", "hepb", "malaria"];
    public static readonly string[] TestResults = ["reactive", "non_reactive"];

    // Section 17 (antenatal) and 28 (postnatal) colour code checklists. Codes: phase_colour_nn.
    public static readonly Dictionary<string, string[]> Factors = new()
    {
        ["antenatal:red"] = Seq("an_red", 16),
        ["antenatal:yellow"] = Seq("an_yellow", 20),
        ["antenatal:green"] = Seq("an_green", 24),
        ["antenatal:white"] = Seq("an_white", 5),
        ["postnatal:red"] = Seq("pn_red", 14),
        ["postnatal:yellow"] = Seq("pn_yellow", 11),
    };

    // Child record.
    public static readonly string[] Regions = ["peninsular", "sabah", "sarawak"];
    public static readonly string[] BirthPlaces = ["home", "clinic", "hospital", "birth_centre", "abc", "other"];
    public static readonly string[] BirthTypes = ["normal", "breech", "forceps", "vacuum", "lscs"];
    public static readonly string[] BirthComplications = ["fetal_distress", "meconium", "prom"];
    public static readonly string[] Plurality = ["single", "twin", "multiple"];
    public static readonly string[] G6pd = ["normal", "deficient"];
    public static readonly string[] HearingTests = ["oae", "aabr", "abr"];
    public static readonly string[] HearingResults = ["pass", "refer"];
    public static readonly string[] WeightStatus = ["normal", "kbb", "kbbt", "mp"];
    public static readonly string[] LengthStatus = ["normal", "b", "bt", "me"];
    public static readonly string[] BmiStatus = ["normal", "s", "st", "rlbb", "lbb"];

    /// <summary>National immunisation schedule in the child record. Age in months; null when the book's text gives none. Region null means every region.</summary>
    public static readonly (string Code, int? AgeMonths, string? Region)[] Vaccines =
    [
        ("bcg", 0, null), ("hepb1", 0, null),
        ("hexa1", 2, null), ("hexa2", 3, null), ("hexa3", 5, null), ("hexa4", 18, null),
        ("pcv1", 4, null), ("pcv2", 6, null), ("pcv3", 15, null),
        ("mmr1", 9, null), ("mmr2", 12, null),
        ("je1", 9, "sarawak"), ("je2", 21, "sarawak"),
        ("measles_sabah", null, "sabah"),
    ];

    /// <summary>Developmental milestones with the book's age range in months (parent fills the age achieved).</summary>
    public static readonly (string Code, decimal From, decimal To)[] Milestones =
    [
        ("smile", 0, 2), ("head_control", 1.5m, 5), ("roll", 2.5m, 5), ("reach", 3, 5), ("turn_to_sound", 3.5m, 8),
        ("sit", 5, 8), ("pincer", 7, 10.5m), ("papa_mama", 9.5m, 13.5m), ("walk_steps", 11.5m, 14.5m), ("cup", 10, 16.5m),
        ("scribble", 12, 24.5m), ("two_words", 14, 26), ("kick_ball", 15, 24), ("undress", 14, 22), ("follow_instructions", 15, 33),
        ("dress", 20, 36), ("jump", 20.5m, 36), ("interactive_play", 20, 42), ("draw_circle", 27, 39),
    ];

    public static bool IsFactor(string phase, string code) =>
        Factors.Where(kv => kv.Key.StartsWith(phase + ":", StringComparison.Ordinal)).Any(kv => kv.Value.Contains(code));

    public static bool IsVaccine(string code) => Vaccines.Any(v => v.Code == code);
    public static bool IsMilestone(string code) => Milestones.Any(m => m.Code == code);

    private static string[] Seq(string prefix, int n) => Enumerable.Range(1, n).Select(i => $"{prefix}_{i:D2}").ToArray();
}
