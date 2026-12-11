using Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Clinic> Clinics => Set<Clinic>();
    public DbSet<Staff> Staff => Set<Staff>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<ActivationCode> ActivationCodes => Set<ActivationCode>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<Room> Rooms => Set<Room>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<QrToken> QrTokens => Set<QrToken>();
    public DbSet<QueueEntry> QueueEntries => Set<QueueEntry>();
    public DbSet<Pregnancy> Pregnancies => Set<Pregnancy>();
    public DbSet<AntenatalVisit> AntenatalVisits => Set<AntenatalVisit>();
    public DbSet<ColourCodeChange> ColourCodeChanges => Set<ColourCodeChange>();
    public DbSet<Child> Children => Set<Child>();
    public DbSet<ChildMeasurement> ChildMeasurements => Set<ChildMeasurement>();
    public DbSet<ChildImmunisation> ChildImmunisations => Set<ChildImmunisation>();
    public DbSet<ChildMilestone> ChildMilestones => Set<ChildMilestone>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Clinic>(e =>
        {
            e.ToTable("clinic");
            e.HasIndex(x => x.Code).IsUnique();
        });
        b.Entity<Staff>(e =>
        {
            e.ToTable("staff", t => t.HasCheckConstraint("ck_staff_role", "role in ('nurse','clinic_admin')"));
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
        });
        b.Entity<Patient>(e =>
        {
            e.ToTable("patient", t =>
            {
                t.HasCheckConstraint("ck_patient_language", "language in ('ms','en')");
                t.HasCheckConstraint("ck_patient_is_demo", "is_demo = true");
                t.HasCheckConstraint("ck_patient_phone_digits", "phone ~ '^[0-9]{8,15}$'");
            });
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.Phone).IsUnique();
            e.HasIndex(x => new { x.ClinicId, x.DisplayName });
        });
        b.Entity<UserAccount>(e =>
        {
            e.ToTable("user_account", t =>
            {
                t.HasCheckConstraint("ck_user_account_one_owner",
                    "(patient_id is not null and staff_id is null and username is null) or (patient_id is null and staff_id is not null and username is not null)");
                t.HasCheckConstraint("ck_user_account_active_has_password", "status <> 'active' or password_hash is not null");
                t.HasCheckConstraint("ck_user_account_status", "status in ('pending','active','disabled')");
            });
            e.HasOne<Patient>().WithMany().HasForeignKey(x => x.PatientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.StaffId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.Username).IsUnique();
            e.HasIndex(x => x.PatientId).IsUnique();
            e.HasIndex(x => x.StaffId).IsUnique();
        });
        b.Entity<RefreshToken>(e =>
        {
            e.ToTable("refresh_token");
            e.HasOne<UserAccount>().WithMany().HasForeignKey(x => x.UserAccountId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.TokenHash).IsUnique();
        });
        b.Entity<ActivationCode>(e =>
        {
            e.ToTable("activation_code");
            e.HasOne<Patient>().WithMany().HasForeignKey(x => x.PatientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.IssuedBy).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.CodeHash).IsUnique();
        });
        b.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_log");
            e.Property(x => x.Id).UseIdentityAlwaysColumn();
            e.Property(x => x.Detail).HasColumnType("jsonb");
            e.Property(x => x.Ip).HasColumnType("inet");
            e.HasOne<UserAccount>().WithMany().HasForeignKey(x => x.ActorUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ClinicId, x.At });
        });
        b.Entity<Room>(e =>
        {
            e.ToTable("room");
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
        });
        b.Entity<Appointment>(e =>
        {
            e.ToTable("appointment", t =>
            {
                t.HasCheckConstraint("ck_appointment_visit_type", "visit_type in ('booking','routine','virtual')");
                t.HasCheckConstraint("ck_appointment_status", "status in ('scheduled','checked_in','cancelled')");
            });
            e.HasOne<Patient>().WithMany().HasForeignKey(x => x.PatientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.PatientId, x.ScheduledAt });
        });

        b.Entity<QrToken>(e =>
        {
            e.ToTable("qr_token");
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasIndex(x => x.ExpiresAt);
        });
        b.Entity<QueueEntry>(e =>
        {
            e.ToTable("queue_entry", t =>
            {
                t.HasCheckConstraint("ck_queue_entry_who", "patient_id is not null or walk_in_name is not null");
                t.HasCheckConstraint("ck_queue_entry_status", "status in ('waiting','called','in_room','completed','missed')");
                t.HasCheckConstraint("ck_queue_entry_source", "source in ('qr','staff')");
                t.HasCheckConstraint("ck_queue_entry_urgent_reason", "urgent = false or urgent_reason is not null");
            });
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Patient>().WithMany().HasForeignKey(x => x.PatientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Appointment>().WithMany().HasForeignKey(x => x.AppointmentId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Room>().WithMany().HasForeignKey(x => x.RoomId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.StaffId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ClinicId, x.QueueDate, x.QueueNo }).IsUnique();
            e.HasIndex(x => new { x.IdempotencyKey, x.PatientId, x.QueueDate }).IsUnique();
            e.HasIndex(x => new { x.ClinicId, x.QueueDate, x.IdempotencyKey }).IsUnique().HasFilter("patient_id IS NULL");
            e.HasIndex(x => new { x.PatientId, x.QueueDate }).IsUnique().HasFilter("status NOT IN ('completed','missed')");
            e.HasIndex(x => new { x.ClinicId, x.QueueDate, x.Status });
        });

        // R1 records (human request 2026-12-11). Synthetic values only; clinic scoped like every other table.
        b.Entity<Pregnancy>(e =>
        {
            e.ToTable("pregnancy", t =>
            {
                t.HasCheckConstraint("ck_pregnancy_status", "status in ('open','closed')");
                t.HasCheckConstraint("ck_pregnancy_colour", "colour is null or colour in ('red','yellow','green','white')");
                t.HasCheckConstraint("ck_pregnancy_colour_phase", "colour_phase is null or colour_phase in ('antenatal','postnatal')");
                t.HasCheckConstraint("ck_pregnancy_gravida", "gravida is null or gravida between 1 and 30");
                t.HasCheckConstraint("ck_pregnancy_para", "(para_births is null or para_births between 0 and 30) and (para_losses is null or para_losses between 0 and 30)");
            });
            e.Property(x => x.Record).HasColumnType("jsonb");
            e.Property(x => x.HeightCm).HasPrecision(5, 1);
            e.Property(x => x.PrePregnancyWeightKg).HasPrecision(5, 2);
            e.Property(x => x.BookingWeightKg).HasPrecision(5, 2);
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Patient>().WithMany().HasForeignKey(x => x.PatientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.CreatedBy).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ClinicId, x.PatientId });
            e.HasIndex(x => x.PatientId).IsUnique().HasFilter("status = 'open'"); // one open pregnancy per mother
        });
        b.Entity<AntenatalVisit>(e =>
        {
            e.ToTable("antenatal_visit", t =>
            {
                t.HasCheckConstraint("ck_antenatal_visit_place", "place in ('K','R')");
                t.HasCheckConstraint("ck_antenatal_visit_urine", "(urine_protein is null or urine_protein in ('nil','trace','p1','p2','p3')) and (urine_sugar is null or urine_sugar in ('nil','trace','p1','p2','p3'))");
                t.HasCheckConstraint("ck_antenatal_visit_presentation", "presentation is null or presentation in ('cephalic','breech','oblique','transverse','palpable','not_palpable')");
                t.HasCheckConstraint("ck_antenatal_visit_bp", "(bp_systolic is null) = (bp_diastolic is null) and (bp_systolic is null or (bp_systolic between 50 and 260 and bp_diastolic between 30 and 180))");
                t.HasCheckConstraint("ck_antenatal_visit_gestation", "gestation_weeks is null or gestation_weeks between 0 and 45");
            });
            e.Property(x => x.WeightKg).HasPrecision(5, 2);
            e.Property(x => x.HbGdl).HasPrecision(4, 1);
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Pregnancy>().WithMany().HasForeignKey(x => x.PregnancyId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.StaffId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.PregnancyId, x.VisitDate });
        });
        b.Entity<ColourCodeChange>(e =>
        {
            e.ToTable("colour_code_change", t =>
            {
                t.HasCheckConstraint("ck_colour_code_change_phase", "phase in ('antenatal','postnatal')");
                t.HasCheckConstraint("ck_colour_code_change_colour", "(phase = 'antenatal' and colour in ('red','yellow','green','white')) or (phase = 'postnatal' and colour in ('red','yellow'))");
            });
            e.Property(x => x.Factors).HasColumnType("jsonb");
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Pregnancy>().WithMany().HasForeignKey(x => x.PregnancyId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.StaffId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.PregnancyId, x.CreatedAt });
        });
        b.Entity<Child>(e =>
        {
            e.ToTable("child", t =>
            {
                t.HasCheckConstraint("ck_child_sex", "sex in ('L','P')");
                t.HasCheckConstraint("ck_child_region", "region in ('peninsular','sabah','sarawak')");
            });
            e.Property(x => x.Record).HasColumnType("jsonb");
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Patient>().WithMany().HasForeignKey(x => x.MotherPatientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Pregnancy>().WithMany().HasForeignKey(x => x.PregnancyId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.CreatedBy).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ClinicId, x.MotherPatientId });
        });
        b.Entity<ChildMeasurement>(e =>
        {
            e.ToTable("child_measurement", t =>
            {
                t.HasCheckConstraint("ck_child_measurement_status", "(weight_status is null or weight_status in ('normal','kbb','kbbt','mp')) and (length_status is null or length_status in ('normal','b','bt','me')) and (bmi_status is null or bmi_status in ('normal','s','st','rlbb','lbb'))");
                t.HasCheckConstraint("ck_child_measurement_any", "weight_kg is not null or length_cm is not null or head_cm is not null");
            });
            e.Property(x => x.WeightKg).HasPrecision(5, 2);
            e.Property(x => x.LengthCm).HasPrecision(5, 1);
            e.Property(x => x.HeadCm).HasPrecision(4, 1);
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Child>().WithMany().HasForeignKey(x => x.ChildId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.StaffId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ChildId, x.MeasuredOn });
        });
        b.Entity<ChildImmunisation>(e =>
        {
            e.ToTable("child_immunisation");
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Child>().WithMany().HasForeignKey(x => x.ChildId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Staff>().WithMany().HasForeignKey(x => x.StaffId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ChildId, x.VaccineCode }).IsUnique();
        });
        b.Entity<ChildMilestone>(e =>
        {
            e.ToTable("child_milestone");
            e.HasOne<Clinic>().WithMany().HasForeignKey(x => x.ClinicId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Child>().WithMany().HasForeignKey(x => x.ChildId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<UserAccount>().WithMany().HasForeignKey(x => x.RecordedBy).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ChildId, x.ItemCode }).IsUnique();
        });

        // snake_case columns; created_at / at default now(); uuid ids default gen_random_uuid().
        foreach (var et in b.Model.GetEntityTypes())
        {
            foreach (var p in et.GetProperties())
            {
                p.SetColumnName(Snake(p.Name));
                if (p.Name is "CreatedAt" or "UpdatedAt" && p.GetDefaultValueSql() is null) p.SetDefaultValueSql("now()");
                if (p.Name == "Id" && p.ClrType == typeof(Guid)) p.SetDefaultValueSql("gen_random_uuid()");
                if (et.ClrType == typeof(AuditLog) && p.Name == "At") p.SetDefaultValueSql("now()");
                if (et.ClrType == typeof(QueueEntry) && p.Name == "Urgent") p.SetDefaultValue(false);
                if (et.ClrType == typeof(UserAccount) && p.Name == "FailedLogins") p.SetDefaultValue(0);
                if (et.ClrType == typeof(UserAccount) && p.Name == "Status") p.SetDefaultValue("pending");
                if (et.ClrType == typeof(Clinic) && p.Name == "Timezone") p.SetDefaultValue("Asia/Kuala_Lumpur");
                if (et.ClrType == typeof(Pregnancy) && p.Name == "Record" || et.ClrType == typeof(Child) && p.Name == "Record") p.SetDefaultValueSql("'{}'::jsonb");
                if (et.ClrType == typeof(ColourCodeChange) && p.Name == "Factors") p.SetDefaultValueSql("'[]'::jsonb");
                if (et.ClrType == typeof(Staff) && p.Name == "Active" || et.ClrType == typeof(Room) && p.Name == "Active")
                    p.SetDefaultValue(true);
            }
        }
    }

    private static string Snake(string s) =>
        string.Concat(s.Select((c, i) => char.IsUpper(c) && i > 0 ? "_" + char.ToLowerInvariant(c) : char.ToLowerInvariant(c).ToString()));
}
