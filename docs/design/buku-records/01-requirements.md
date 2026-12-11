# R1: Mother and child health records (requirements and gap list)

Status: draft for the human's review, 2026-12-11. Prototype only, not approved by the Ministry of Health (MOH). Synthetic data only.

## 1. Why this slice exists

The human asked on 2026-12-11 for the app to follow MOH's own paper books, through the full SDLC, in the staff web app, the mother app and the API. Until now the product (Option A, FR-01 to FR-16) was a queue and check-in tool with no record content. This slice is a **human-requested scope change** after the 2026-10-14 freeze. It is recorded in `docs/work/status.md`.

## 2. Sources read (all three, every page the text layer exposes)

| Ref | Document | Notes |
| --- | --- | --- |
| S-M | Rekod Kesihatan Ibu, KIK/1(b)/96 Pindaan 2020 (clinic copy) | 53 pages, 31 sections. Some pages repeat in the PDF. |
| S-G | Buku Panduan Penggunaan dan Pengisian Buku Rekod Kesihatan Ibu Hamil 2020 | Who fills what, when, codes, reference values. |
| S-C | Rekod Kesihatan Bayi dan Kanak-kanak 0 hingga 6 tahun (perempuan) | About 94 pages. Growth charts are images only (no text layer). |

Limits of the research: the PDFs were read through a text extractor, so chart images (fetal growth, child growth) were not readable. The boy edition was not supplied; in the girl edition's text the only sex-specific item is the L/P box, so the difference between editions is expected to be the growth chart pages (sex-specific reference curves) and the cover colour. To confirm with the boy edition PDF.

## 3. What the books contain (summary)

### 3.1 Mother record (S-M, S-G)

Two copies exist: KIK/1(a)/96 kept by the mother (adds fetal movement chart and health education pages) and KIK/1(b)/96 kept by the clinic (adds preferred delivery place and supervisor review). One record per pregnancy.

| No. | Section | Filled by, when (S-G) |
| --- | --- | --- |
| 1 | Maklumat Ibu: registration no. (from KIB 101), ID, age, name, address 1 and 2, colour code sticker, THA/LNMP, TAL/EDD, REDD, gravida, para ("3 + 1") | Staff at registration |
| 2 | Perihal Kandungan Lalu: year, outcome, delivery type, place and attendant, sex, birth weight, complications, breastfeeding, child now | Staff at registration |
| 3 | Riwayat Kesihatan Ibu dan Keluarga: menstrual days and cycle, family planning, smoking (mother, husband), 11 conditions, family history, TB cough over 2 weeks, tetanus doses | Staff at registration |
| 4 | Akuan Pengambilan Darah (blood test consent) | Mother signs, witness |
| 5 | Keputusan Ujian Darah: blood group, Rh, syphilis, HIV, hepatitis B, malaria | Staff as results come |
| 6 | Akuan Tidak Setuju Rawatan (refusal) | Mother, MO, witness |
| 7 | MO and dental examination (RME 1, 2) | MO, dental officer |
| 8 to 10 | OGTT criteria, OGTT result, blood sugar profile | Staff |
| 11 to 12 | BP monitoring, pre-eclampsia profile | Staff, examiner |
| 13 | Gestational weight gain (IOM 2009 by pre-pregnancy BMI) | Staff, each visit |
| 14 | Hb monitoring | Staff (anaemic mothers) |
| 15 to 16 | Ultrasound, fetal growth chart | Examiner, MO |
| 17 | Colour code checklist (red, yellow, green, white) | Staff, each visit |
| 18 | VTE risk score | Nurse, reviewed by MO |
| 19 | Fetal movement chart (mother's copy) | Mother from 28 weeks |
| 20 | Pemeriksaan Kandungan Semasa (visit table) | Staff, each visit |
| 21 to 22 | Hospital admission, discharge notes | Hospital |
| 23 | Birth record (mother and baby) | Birth attendant |
| 24 to 29 | Postnatal home care, problems, thromboprophylaxis, breastfeeding checklist, postnatal colour code, 1 month check | Home visit staff, MO |
| 30 | Health education log | Educator, mother signs |
| 31 | Record review by supervisor | Supervisor |

Rules taken from S-G: colour changes keep the old sticker partly visible (so history matters); postnatal colours are red and yellow only; gestation is written as weeks/52 from LNMP; abnormal values are written in red ink; LK = clinic visit, LR = home visit; urine codes are nil, trace, +, ++, +++; presentation codes cephalic, breech, oblique, transverse, palpable, not palpable; OGTT normal is fasting under 5.1 and 2 hours under 7.8 mmol/L; weight gain targets by BMI category (under 18.5: 12.5 to 18 kg; 18.5 to 24.9: 11.5 to 16 kg; 25 to 29.9: 7 to 11.5 kg; 30 and over: 5 to 9 kg).

### 3.2 Child record (S-C)

Registration (name, mother, date of birth, MyKid), visit schedule (monthly to 6 months, 2-monthly to 12 months, 3-monthly to 2 years, 6-monthly to 4 years, yearly to 6 years), immunisation record, sociodemographics and siblings, antenatal summary, birth record (time, place, gestation, birth type, complications, plurality, Apgar 1/5/10/20, weight, length, head circumference, mother's blood group, vitamin K), newborn examination, cord blood G6PD and TSH/T4, hearing screen per ear, parent guidance, developmental milestones (parent fills the age achieved), age checklists, M-CHAT at 18 months, 2 and 3 years, doctor examinations by age, growth (weight, length or height, BMI, head circumference, with staff-ticked status: normal, KBB, KBBT, MP; B, BT, ME; S, ST, RLBB, LBB; add 0.7 cm when a child under 2 is measured standing), postnatal baby care table, jaundice (SNNJ) form, feeding guidance, dental records and fluoride varnish, eye check at 4 years, safety and parenting guidance.

National immunisation schedule in S-C: BCG and hepatitis B dose 1 at birth; DTaP-IPV-HepB-Hib at 2, 3 and 5 months and 18 months; pneumococcal at 4 and 6 months and 15 months; MMR at 9 and 12 months; JE at 9 and 21 months (Sarawak only); measles (Sabah only, age not in the text layer).

## 4. Requirements for R1

IDs continue the existing FR numbering under a new R prefix so the frozen FR-01 to FR-16 stay untouched.

### Must

- **R-01 Pregnancy record.** A nurse creates one record per pregnancy for a mother in her clinic, with registration no., LNMP (or month and year only when uncertain), EDD, REDD, gravida, para, height, booking and pre-pregnancy weight. The app suggests EDD as LNMP + 280 days; the nurse confirms it. One open pregnancy per mother.
- **R-02 History sections.** The nurse records sections 2, 3 and 5 (previous pregnancies, health and family history, tetanus doses, blood tests) and OGTT results (section 9).
- **R-03 Visit table.** The nurse adds a row per antenatal visit with the columns of section 20. Values the guide marks for red ink are shown in red with a text label (not colour alone).
- **R-04 Colour code.** The nurse ticks factors from the section 17 checklist and picks the colour. The system never picks or changes the colour itself. Every change is kept as history (like the overlapping stickers), with factors, who and when. Postnatal colours are red and yellow only.
- **R-05 Child record.** A nurse creates a child record linked to the mother (and to the pregnancy when known): name, sex (L or P), date of birth, birth record, newborn screening (G6PD, TSH, T4, hearing per ear).
- **R-06 Immunisation.** The national schedule is shown with the due date from date of birth. The nurse records a dose with date and batch no. Regional vaccines show only when the child's region needs them.
- **R-07 Growth.** The nurse records weight, length or height (with the standing flag), head circumference and the status codes from the book. BMI is calculated. Reference curves are not drawn in R1 (see gaps).
- **R-08 Milestones.** The mother records the date her child reached each milestone in the mother app. The app shows the book's typical age range next to each one.
- **R-09 Mother app read view.** The mother sees her pregnancy summary (weeks today, EDD, colour code), visit table, blood test results, and each child's immunisation, growth and milestones. Read only, except R-08.
- **R-10 Safety and rules.** Every write is audited (field names only, no values). Every query is clinic scoped. Mothers only see their own records. BM and EN on every screen. MOH and safety notices stay on every screen. Synthetic data only.

### Should (R1 if time allows, otherwise R2)

- **R-11** Gestational weight gain view (IOM table by pre-pregnancy BMI) from the visit weights.
- **R-12** Ultrasound entries (section 15).

### Not in R1 (gap list for R2 and later)

| Gap | Book section | Why not now |
| --- | --- | --- |
| Identity and address fields (MyKad, MyKid, address) | M1, C1 | Repo rule: synthetic data, no IC numbers or addresses. Needs a privacy design and a pilot agreement first. |
| Consent and refusal forms, signatures | M4, M6, M30 | Signatures and declarations stay on paper; digital consent needs legal review. |
| MO and dental exam, VTE score, pre-eclampsia profile, BP and sugar monitoring, Hb chart | M7, M10 to M12, M14, M18 | Specialist sections, used by fewer mothers. |
| Fetal growth chart and child growth reference curves | M16, C growth charts | Chart data is in images only; needs the official WHO / Raman reference tables, not values typed from memory. |
| Fetal movement chart (mother's copy) | M19 | Good next candidate for the mother app. |
| Admissions, discharge, birth record (mother side), postnatal care, thromboprophylaxis, breastfeeding checklist, 1 month check | M21 to M29 | Hospital and home visit workflows. |
| Supervisor review | M31 | Needs a supervisor role. |
| Newborn examination detail, jaundice SNNJ form, postnatal baby table, M-CHAT, doctor exams by age, dental, eye | C | Large; next child slices. |
| Boy edition check | C | Boy PDF not supplied. |
| Offline entry, paper sync, HMIS export | all | Out of scope for the prototype. |

## 5. Gap list against the current apps (before R1)

| Area | Today | Needed for R1 |
| --- | --- | --- |
| Data model | patient holds name, phone, language only (`ck_patient_is_demo`); no record tables | 7 new tables (pregnancy, antenatal_visit, colour_code_change, child, child_measurement, child_immunisation, child_milestone) |
| API | auth, queue, search, codes, me | record read and write endpoints for staff; read plus milestone write for mothers |
| Staff web | Queue, Patients (search, walk-in, codes), Codes | Records page: find a mother, open her book, edit sections, visits, colour, children |
| Mother app | Home, Scan, Status, Settings | "My health book" from Home (the tab bar keeps four tabs so it stays one row at 320 px): pregnancy, visits, tests, children, milestones |
| Rules | "No clinical fields" comment in Entities.cs | Changed by this request: clinical fields with synthetic values only |
| Supabase RLS | loop over all public tables in 02-harden.sql | re-run 02-harden.sql after the migration so the new tables get RLS |

## 6. Questions only the human can answer

1. Keep identity and address fields out (as now) or plan them for a later slice with a privacy review?
2. Which region should the demo clinic use for regional vaccines (Peninsular, Sabah, Sarawak)?
3. Confirm the boy edition link so the edition differences can be checked.
4. Malay wording in this slice was written by the developer side and needs native review, like the rest of the app.
