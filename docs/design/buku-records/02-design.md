# R1 mother and child records: design

Requested by the human on 2026-12-11 (see 01-requirements.md for sources, section map, rules and gaps).
Release R1 covers the mother book KIK/1(b)/96 (2020 edition) sections 1 to 18 and 28 that a clinic nurse uses at most visits, and
the child record 0 to 6 years (birth, screening, growth, immunisation, milestones). Everything else is listed in 01-requirements.md section 4.

## Data model (migration 20261211120000_R1_Records)

| Table | Holds | Key rules |
| --- | --- | --- |
| pregnancy | one pregnancy of one mother: header fields (LNMP, EDD, REDD, gravida, para, height, weights), current colour, `record` jsonb (sections 2, 3, 5, 9, 12, 15) | at most one `open` per patient (filtered unique index); `version` for optimistic concurrency; closed is read only |
| antenatal_visit | one row per visit (section 18) | codes checked (place K/R, urine, presentation); BP both or neither |
| colour_code_change | append-only history of colour code decisions (sections 17, 28) | staff choose colour and factors; postnatal is red or yellow only; app grants SELECT and INSERT only |
| child | one child record, linked to the mother (and optionally the pregnancy) | sex L/P picks the edition; region drives regional vaccines; `record` jsonb (birth, screening) |
| child_measurement | weight, length, head, standing flag, staff-ticked statuses | no reference curves in R1 |
| child_immunisation | one row per dose | unique (child, vaccine) |
| child_milestone | date a milestone was reached, recorded by the parent | unique (child, item); upsert |

All tables carry `clinic_id`; every query filters on the clinic from the token. Audit rows are written for every change and hold only the
entity id and field names, never values. Values in the demo are invented (`patient.is_demo` stays true; no IC number, address or real patient).

## API

Staff (`/api/v1/staff`, Staff policy to read, Nurse policy to write; clinic admins read only):
`GET /patients/{id}/book`, `POST /patients/{id}/pregnancies`, `GET|PATCH /pregnancies/{id}`, `POST /pregnancies/{id}/visits`, `PATCH /visits/{id}`,
`POST /pregnancies/{id}/colour`, `POST /patients/{id}/children`, `GET|PATCH /children/{id}`, `POST /children/{id}/measurements`,
`POST /children/{id}/immunisations`, `PATCH /immunisations/{id}`.

Mother (`/api/v1`, Patient policy): `GET /book`, `GET /children/{id}`, `POST /children/{id}/milestones`.

Errors use the existing `{ code, message }` shape: `stale` (409, version mismatch), `closed` (409), `open_pregnancy` (409), `already_recorded` (409),
`not_staff` (403), `invalid` (400). No DELETE routes (S7 rule).

## Screens

Staff web, nurse only: **Records** in the side nav. Find a mother (same privacy-safe search), then tabs:
Mother (header, previous pregnancies, history, tetanus, blood tests, OGTT, ultrasound, close record), Visits (table and form),
Colour code (current, set, history), Children (add child, birth and screening, growth, immunisation schedule, milestones read only).

Mother app: **Open my health book** on Home (the tab bar keeps four tabs so it stays on one row at 320 px, which the layout e2e checks).
Book screen is read only; the child screen lets the parent save the date each milestone was reached. The safety and MOH notices show as on every signed-in screen.

Shared `core/records.ts` (identical in web and mobile, kept in step with `api/Data/RecordCatalogue.cs`): types, code lists, BM and EN labels,
and helpers. The only calculations are the ones the MOH guide states: EDD = LNMP + 280 days (shown as a suggestion the nurse accepts),
weeks from LNMP, BMI, IOM 2009 weight gain range, OGTT outside range (fasting 5.1 or more, 2 hours 7.8 or more mmol/L), urine + or more.
No BP or Hb threshold is shown because the guide gives none. The app never picks a colour code or a growth status.

## Tests

- API (`api/Tests/R1Tests.cs`): nurse flow with audit holding no values; code and range checks; clinic scoping, clinic admin read only,
  mothers kept off staff routes; child, measurements, doses, milestones; seed check. S1 T9 now allows clinical terms only in the 7 R1 tables;
  S7 checks the new paths refuse DELETE.
- Web and mobile unit (`core/records.spec.ts`): labels in both languages, every code labelled, factor labels, date helpers, guide thresholds, regional vaccines.
- Not yet written: Playwright e2e for the new screens.

## Open items

- Colour code factor wording: the book's checklist text was not captured, so factors show as "Yellow list item 3". Type the wording from the book before a pilot.
- Malay wording needs native review (as for the rest of the app).
- Boy edition PDF not supplied; the layout is assumed to match the girl edition.
- After the migration, re-run `db/supabase/02-harden.sql` so the new tables get RLS.
