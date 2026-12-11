using System;
using Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Data.Migrations
{
    /// <summary>
    /// R1 mother and child records (human request 2026-12-11). Written by hand because the .NET SDK was not available
    /// where it was prepared; the model snapshot was updated to match. Check with `dotnet ef migrations has-pending-model-changes`.
    /// </summary>
    [DbContext(typeof(AppDbContext))]
    [Migration("20261211120000_R1_Records")]
    public partial class R1_Records : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "pregnancy",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    clinic_id = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    registration_no = table.Column<string>(type: "text", nullable: true),
                    lnmp = table.Column<DateOnly>(type: "date", nullable: true),
                    lnmp_uncertain = table.Column<bool>(type: "boolean", nullable: false),
                    edd = table.Column<DateOnly>(type: "date", nullable: true),
                    redd = table.Column<DateOnly>(type: "date", nullable: true),
                    gravida = table.Column<int>(type: "integer", nullable: true),
                    para_births = table.Column<int>(type: "integer", nullable: true),
                    para_losses = table.Column<int>(type: "integer", nullable: true),
                    height_cm = table.Column<decimal>(type: "numeric(5,1)", precision: 5, scale: 1, nullable: true),
                    pre_pregnancy_weight_kg = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    booking_weight_kg = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    colour = table.Column<string>(type: "text", nullable: true),
                    colour_phase = table.Column<string>(type: "text", nullable: true),
                    record = table.Column<string>(type: "jsonb", nullable: false, defaultValueSql: "'{}'::jsonb"),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pregnancy", x => x.id);
                    table.CheckConstraint("ck_pregnancy_colour", "colour is null or colour in ('red','yellow','green','white')");
                    table.CheckConstraint("ck_pregnancy_colour_phase", "colour_phase is null or colour_phase in ('antenatal','postnatal')");
                    table.CheckConstraint("ck_pregnancy_gravida", "gravida is null or gravida between 1 and 30");
                    table.CheckConstraint("ck_pregnancy_para", "(para_births is null or para_births between 0 and 30) and (para_losses is null or para_losses between 0 and 30)");
                    table.CheckConstraint("ck_pregnancy_status", "status in ('open','closed')");
                    table.ForeignKey(
                        name: "FK_pregnancy_clinic_clinic_id",
                        column: x => x.clinic_id,
                        principalTable: "clinic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_pregnancy_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_pregnancy_staff_created_by",
                        column: x => x.created_by,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "child",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    clinic_id = table.Column<Guid>(type: "uuid", nullable: false),
                    mother_patient_id = table.Column<Guid>(type: "uuid", nullable: false),
                    pregnancy_id = table.Column<Guid>(type: "uuid", nullable: true),
                    display_name = table.Column<string>(type: "text", nullable: false),
                    sex = table.Column<string>(type: "text", nullable: false),
                    date_of_birth = table.Column<DateOnly>(type: "date", nullable: false),
                    region = table.Column<string>(type: "text", nullable: false),
                    record = table.Column<string>(type: "jsonb", nullable: false, defaultValueSql: "'{}'::jsonb"),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_child", x => x.id);
                    table.CheckConstraint("ck_child_region", "region in ('peninsular','sabah','sarawak')");
                    table.CheckConstraint("ck_child_sex", "sex in ('L','P')");
                    table.ForeignKey(
                        name: "FK_child_clinic_clinic_id",
                        column: x => x.clinic_id,
                        principalTable: "clinic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_patient_mother_patient_id",
                        column: x => x.mother_patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_pregnancy_pregnancy_id",
                        column: x => x.pregnancy_id,
                        principalTable: "pregnancy",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_staff_created_by",
                        column: x => x.created_by,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "antenatal_visit",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    clinic_id = table.Column<Guid>(type: "uuid", nullable: false),
                    pregnancy_id = table.Column<Guid>(type: "uuid", nullable: false),
                    visit_date = table.Column<DateOnly>(type: "date", nullable: false),
                    place = table.Column<string>(type: "text", nullable: false),
                    gestation_weeks = table.Column<int>(type: "integer", nullable: true),
                    weight_kg = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    bp_systolic = table.Column<int>(type: "integer", nullable: true),
                    bp_diastolic = table.Column<int>(type: "integer", nullable: true),
                    pulse = table.Column<int>(type: "integer", nullable: true),
                    oedema = table.Column<bool>(type: "boolean", nullable: true),
                    urine_protein = table.Column<string>(type: "text", nullable: true),
                    urine_sugar = table.Column<string>(type: "text", nullable: true),
                    hb_gdl = table.Column<decimal>(type: "numeric(4,1)", precision: 4, scale: 1, nullable: true),
                    fundal_height_cm = table.Column<int>(type: "integer", nullable: true),
                    presentation = table.Column<string>(type: "text", nullable: true),
                    fetal_heart_rate = table.Column<int>(type: "integer", nullable: true),
                    fetal_movement = table.Column<bool>(type: "boolean", nullable: true),
                    notes = table.Column<string>(type: "text", nullable: true),
                    next_appointment = table.Column<DateOnly>(type: "date", nullable: true),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_antenatal_visit", x => x.id);
                    table.CheckConstraint("ck_antenatal_visit_bp", "(bp_systolic is null) = (bp_diastolic is null) and (bp_systolic is null or (bp_systolic between 50 and 260 and bp_diastolic between 30 and 180))");
                    table.CheckConstraint("ck_antenatal_visit_gestation", "gestation_weeks is null or gestation_weeks between 0 and 45");
                    table.CheckConstraint("ck_antenatal_visit_place", "place in ('K','R')");
                    table.CheckConstraint("ck_antenatal_visit_presentation", "presentation is null or presentation in ('cephalic','breech','oblique','transverse','palpable','not_palpable')");
                    table.CheckConstraint("ck_antenatal_visit_urine", "(urine_protein is null or urine_protein in ('nil','trace','p1','p2','p3')) and (urine_sugar is null or urine_sugar in ('nil','trace','p1','p2','p3'))");
                    table.ForeignKey(
                        name: "FK_antenatal_visit_clinic_clinic_id",
                        column: x => x.clinic_id,
                        principalTable: "clinic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_antenatal_visit_pregnancy_pregnancy_id",
                        column: x => x.pregnancy_id,
                        principalTable: "pregnancy",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_antenatal_visit_staff_staff_id",
                        column: x => x.staff_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "colour_code_change",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    clinic_id = table.Column<Guid>(type: "uuid", nullable: false),
                    pregnancy_id = table.Column<Guid>(type: "uuid", nullable: false),
                    phase = table.Column<string>(type: "text", nullable: false),
                    colour = table.Column<string>(type: "text", nullable: false),
                    factors = table.Column<string>(type: "jsonb", nullable: false, defaultValueSql: "'[]'::jsonb"),
                    note = table.Column<string>(type: "text", nullable: true),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_colour_code_change", x => x.id);
                    table.CheckConstraint("ck_colour_code_change_colour", "(phase = 'antenatal' and colour in ('red','yellow','green','white')) or (phase = 'postnatal' and colour in ('red','yellow'))");
                    table.CheckConstraint("ck_colour_code_change_phase", "phase in ('antenatal','postnatal')");
                    table.ForeignKey(
                        name: "FK_colour_code_change_clinic_clinic_id",
                        column: x => x.clinic_id,
                        principalTable: "clinic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_colour_code_change_pregnancy_pregnancy_id",
                        column: x => x.pregnancy_id,
                        principalTable: "pregnancy",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_colour_code_change_staff_staff_id",
                        column: x => x.staff_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "child_immunisation",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    clinic_id = table.Column<Guid>(type: "uuid", nullable: false),
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    vaccine_code = table.Column<string>(type: "text", nullable: false),
                    given_on = table.Column<DateOnly>(type: "date", nullable: false),
                    batch_no = table.Column<string>(type: "text", nullable: true),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_child_immunisation", x => x.id);
                    table.ForeignKey(
                        name: "FK_child_immunisation_child_child_id",
                        column: x => x.child_id,
                        principalTable: "child",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_immunisation_clinic_clinic_id",
                        column: x => x.clinic_id,
                        principalTable: "clinic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_immunisation_staff_staff_id",
                        column: x => x.staff_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "child_measurement",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    clinic_id = table.Column<Guid>(type: "uuid", nullable: false),
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    measured_on = table.Column<DateOnly>(type: "date", nullable: false),
                    weight_kg = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    length_cm = table.Column<decimal>(type: "numeric(5,1)", precision: 5, scale: 1, nullable: true),
                    standing = table.Column<bool>(type: "boolean", nullable: false),
                    head_cm = table.Column<decimal>(type: "numeric(4,1)", precision: 4, scale: 1, nullable: true),
                    weight_status = table.Column<string>(type: "text", nullable: true),
                    length_status = table.Column<string>(type: "text", nullable: true),
                    bmi_status = table.Column<string>(type: "text", nullable: true),
                    staff_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_child_measurement", x => x.id);
                    table.CheckConstraint("ck_child_measurement_any", "weight_kg is not null or length_cm is not null or head_cm is not null");
                    table.CheckConstraint("ck_child_measurement_status", "(weight_status is null or weight_status in ('normal','kbb','kbbt','mp')) and (length_status is null or length_status in ('normal','b','bt','me')) and (bmi_status is null or bmi_status in ('normal','s','st','rlbb','lbb'))");
                    table.ForeignKey(
                        name: "FK_child_measurement_child_child_id",
                        column: x => x.child_id,
                        principalTable: "child",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_measurement_clinic_clinic_id",
                        column: x => x.clinic_id,
                        principalTable: "clinic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_measurement_staff_staff_id",
                        column: x => x.staff_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "child_milestone",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    clinic_id = table.Column<Guid>(type: "uuid", nullable: false),
                    child_id = table.Column<Guid>(type: "uuid", nullable: false),
                    item_code = table.Column<string>(type: "text", nullable: false),
                    achieved_on = table.Column<DateOnly>(type: "date", nullable: false),
                    recorded_by = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_child_milestone", x => x.id);
                    table.ForeignKey(
                        name: "FK_child_milestone_child_child_id",
                        column: x => x.child_id,
                        principalTable: "child",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_milestone_clinic_clinic_id",
                        column: x => x.clinic_id,
                        principalTable: "clinic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_child_milestone_user_account_recorded_by",
                        column: x => x.recorded_by,
                        principalTable: "user_account",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_pregnancy_clinic_id_patient_id",
                table: "pregnancy",
                columns: new[] { "clinic_id", "patient_id" });

            migrationBuilder.CreateIndex(
                name: "IX_pregnancy_patient_id",
                table: "pregnancy",
                column: "patient_id",
                unique: true,
                filter: "status = 'open'");

            migrationBuilder.CreateIndex(
                name: "IX_pregnancy_created_by",
                table: "pregnancy",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_child_clinic_id_mother_patient_id",
                table: "child",
                columns: new[] { "clinic_id", "mother_patient_id" });

            migrationBuilder.CreateIndex(
                name: "IX_child_created_by",
                table: "child",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_child_mother_patient_id",
                table: "child",
                column: "mother_patient_id");

            migrationBuilder.CreateIndex(
                name: "IX_child_pregnancy_id",
                table: "child",
                column: "pregnancy_id");

            migrationBuilder.CreateIndex(
                name: "IX_antenatal_visit_pregnancy_id_visit_date",
                table: "antenatal_visit",
                columns: new[] { "pregnancy_id", "visit_date" });

            migrationBuilder.CreateIndex(
                name: "IX_antenatal_visit_clinic_id",
                table: "antenatal_visit",
                column: "clinic_id");

            migrationBuilder.CreateIndex(
                name: "IX_antenatal_visit_staff_id",
                table: "antenatal_visit",
                column: "staff_id");

            migrationBuilder.CreateIndex(
                name: "IX_colour_code_change_pregnancy_id_created_at",
                table: "colour_code_change",
                columns: new[] { "pregnancy_id", "created_at" });

            migrationBuilder.CreateIndex(
                name: "IX_colour_code_change_clinic_id",
                table: "colour_code_change",
                column: "clinic_id");

            migrationBuilder.CreateIndex(
                name: "IX_colour_code_change_staff_id",
                table: "colour_code_change",
                column: "staff_id");

            migrationBuilder.CreateIndex(
                name: "IX_child_immunisation_child_id_vaccine_code",
                table: "child_immunisation",
                columns: new[] { "child_id", "vaccine_code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_child_immunisation_clinic_id",
                table: "child_immunisation",
                column: "clinic_id");

            migrationBuilder.CreateIndex(
                name: "IX_child_immunisation_staff_id",
                table: "child_immunisation",
                column: "staff_id");

            migrationBuilder.CreateIndex(
                name: "IX_child_measurement_child_id_measured_on",
                table: "child_measurement",
                columns: new[] { "child_id", "measured_on" });

            migrationBuilder.CreateIndex(
                name: "IX_child_measurement_clinic_id",
                table: "child_measurement",
                column: "clinic_id");

            migrationBuilder.CreateIndex(
                name: "IX_child_measurement_staff_id",
                table: "child_measurement",
                column: "staff_id");

            migrationBuilder.CreateIndex(
                name: "IX_child_milestone_child_id_item_code",
                table: "child_milestone",
                columns: new[] { "child_id", "item_code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_child_milestone_clinic_id",
                table: "child_milestone",
                column: "clinic_id");

            migrationBuilder.CreateIndex(
                name: "IX_child_milestone_recorded_by",
                table: "child_milestone",
                column: "recorded_by");

            migrationBuilder.Sql(@"
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dbp_app') THEN
    GRANT SELECT, INSERT, UPDATE ON pregnancy, antenatal_visit, child, child_measurement, child_immunisation, child_milestone TO dbp_app;
    GRANT SELECT, INSERT ON colour_code_change TO dbp_app;
  END IF;
END $$;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "child_milestone");

            migrationBuilder.DropTable(
                name: "child_measurement");

            migrationBuilder.DropTable(
                name: "child_immunisation");

            migrationBuilder.DropTable(
                name: "colour_code_change");

            migrationBuilder.DropTable(
                name: "antenatal_visit");

            migrationBuilder.DropTable(
                name: "child");

            migrationBuilder.DropTable(
                name: "pregnancy");

        }
    }
}
