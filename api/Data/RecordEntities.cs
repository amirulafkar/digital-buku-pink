namespace Data.Entities;

// R1 (human request 2026-12-11): mother and child health records shaped on MOH Buku Pink KIK/1(b)/96 (2020)
// and the child record 0 to 6 years. Synthetic values only. Still no IC number, address or real patient.
// Book sections that are mostly free form live in a jsonb document (Record) whose shape is fixed by the API (Api/RecordDocs.cs).

/// <summary>One mother record per pregnancy (book section 1 plus the jsonb sections 2, 3, 5, 9, 15).</summary>
public class Pregnancy
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClinicId { get; set; }
    public Guid PatientId { get; set; }
    public string Status { get; set; } = PregnancyStatus.Open; // open | closed
    public string? RegistrationNo { get; set; }
    public DateOnly? Lnmp { get; set; } // THA
    public bool LnmpUncertain { get; set; } // only month and year known
    public DateOnly? Edd { get; set; } // TAL, confirmed by staff
    public DateOnly? Redd { get; set; } // re-dated from ultrasound
    public int? Gravida { get; set; }
    public int? ParaBirths { get; set; } // births at 22 weeks or more
    public int? ParaLosses { get; set; } // miscarriages, written "3 + 1"
    public decimal? HeightCm { get; set; }
    public decimal? PrePregnancyWeightKg { get; set; }
    public decimal? BookingWeightKg { get; set; }
    public string? Colour { get; set; } // current colour code, set by staff only
    public string? ColourPhase { get; set; } // antenatal | postnatal
    public string Record { get; set; } = "{}"; // jsonb
    public int Version { get; set; } = 1;
    public Guid CreatedBy { get; set; } // staff id
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

/// <summary>Book section 20, Pemeriksaan Kandungan Semasa. One row per visit.</summary>
public class AntenatalVisit
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClinicId { get; set; }
    public Guid PregnancyId { get; set; }
    public DateOnly VisitDate { get; set; }
    public string Place { get; set; } = "K"; // K clinic (LK) | R home (LR)
    public int? GestationWeeks { get; set; }
    public decimal? WeightKg { get; set; }
    public int? BpSystolic { get; set; }
    public int? BpDiastolic { get; set; }
    public int? Pulse { get; set; }
    public bool? Oedema { get; set; }
    public string? UrineProtein { get; set; } // nil | trace | p1 | p2 | p3
    public string? UrineSugar { get; set; }
    public decimal? HbGdl { get; set; }
    public int? FundalHeightCm { get; set; }
    public string? Presentation { get; set; }
    public int? FetalHeartRate { get; set; }
    public bool? FetalMovement { get; set; }
    public string? Notes { get; set; } // problems, management and treatment
    public DateOnly? NextAppointment { get; set; }
    public Guid StaffId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

/// <summary>Book section 17 and 28: each colour sticker. Kept as history; staff choose the colour, never the system.</summary>
public class ColourCodeChange
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClinicId { get; set; }
    public Guid PregnancyId { get; set; }
    public string Phase { get; set; } = "antenatal"; // antenatal | postnatal
    public string Colour { get; set; } = ""; // red | yellow | green | white (white antenatal only; postnatal red | yellow)
    public string Factors { get; set; } = "[]"; // jsonb array of checklist codes
    public string? Note { get; set; }
    public Guid StaffId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

/// <summary>Child health record 0 to 6 years. Birth record and newborn screening live in the jsonb document.</summary>
public class Child
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClinicId { get; set; }
    public Guid MotherPatientId { get; set; }
    public Guid? PregnancyId { get; set; }
    public string DisplayName { get; set; } = "";
    public string Sex { get; set; } = "P"; // L lelaki | P perempuan (book edition follows this)
    public DateOnly DateOfBirth { get; set; }
    public string Region { get; set; } = "peninsular"; // peninsular | sabah | sarawak (regional vaccines)
    public string Record { get; set; } = "{}"; // jsonb
    public int Version { get; set; } = 1;
    public Guid CreatedBy { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

public class ChildMeasurement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClinicId { get; set; }
    public Guid ChildId { get; set; }
    public DateOnly MeasuredOn { get; set; }
    public decimal? WeightKg { get; set; }
    public decimal? LengthCm { get; set; } // as measured; the 0.7 cm rule is applied on display
    public bool Standing { get; set; }
    public decimal? HeadCm { get; set; }
    public string? WeightStatus { get; set; } // ticked by staff
    public string? LengthStatus { get; set; }
    public string? BmiStatus { get; set; }
    public Guid StaffId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public class ChildImmunisation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClinicId { get; set; }
    public Guid ChildId { get; set; }
    public string VaccineCode { get; set; } = "";
    public DateOnly GivenOn { get; set; }
    public string? BatchNo { get; set; }
    public Guid StaffId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

/// <summary>Developmental milestones: the parent records the date in the mother app.</summary>
public class ChildMilestone
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClinicId { get; set; }
    public Guid ChildId { get; set; }
    public string ItemCode { get; set; } = "";
    public DateOnly AchievedOn { get; set; }
    public Guid RecordedBy { get; set; } // user account id
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

public static class PregnancyStatus
{
    public const string Open = "open", Closed = "closed";
}
