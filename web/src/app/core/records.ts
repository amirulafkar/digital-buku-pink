/**
 * R1 mother and child records (human request 2026-12-11).
 * Shapes, code lists, BM and EN labels and small date and number helpers for the MOH Buku Pink KIK/1(b)/96 (2020)
 * and the child record 0 to 6 years. This file is the same in web and mobile (src/app/core/records.ts); keep them in step,
 * and keep the codes in step with api/Data/RecordCatalogue.cs.
 * The app never picks a colour code or a status tick: staff do. Malay wording needs native review like the rest of the app.
 */

export type RecLang = 'ms' | 'en';

// ---------- shapes returned by the API ----------
export interface PreviousPregnancy {
  year?: number; outcome?: string; gestationWeeks?: number; deliveryType?: string; place?: string; sex?: string;
  birthWeightKg?: number; complications?: string; babyNow?: string;
}
export interface History {
  menstrualDays?: number; cycleDays?: number; familyPlanning?: { used?: boolean; method?: string; durationMonths?: number };
  smokingMother?: boolean; smokingHusband?: boolean; conditions?: string[]; conditionsOther?: string;
  familyConditions?: string[]; familyOther?: string; tbCough2Weeks?: boolean;
}
export interface TetanusDose { dose?: string; date?: string; batchNo?: string; expiryDate?: string }
export interface BloodTests { bloodGroup?: string; rhesus?: string; entries?: { test?: string; date?: string; result?: string }[] }
export interface Ogtt { date?: string; fastingMmol?: number; twoHourMmol?: number }
export interface Ultrasound { date?: string; gestationWeeks?: number; findings?: string }
export interface MotherRecord {
  previousPregnancies?: PreviousPregnancy[]; history?: History; tetanus?: TetanusDose[]; bloodTests?: BloodTests;
  ogtt?: Ogtt[]; ultrasound?: Ultrasound[]; preferredDeliveryPlace?: string;
}
export interface Visit {
  id?: string; visitDate: string; place: string; gestationWeeks?: number | null; weightKg?: number | null;
  bpSystolic?: number | null; bpDiastolic?: number | null; pulse?: number | null; oedema?: boolean | null;
  urineProtein?: string | null; urineSugar?: string | null; hbGdl?: number | null; fundalHeightCm?: number | null;
  presentation?: string | null; fetalHeartRate?: number | null; fetalMovement?: boolean | null; notes?: string | null;
  nextAppointment?: string | null; updatedAt?: string;
}
export interface ColourChange { id: string; phase: string; colour: string; factors: string[]; note: string | null; createdAt: string }
export interface Pregnancy {
  id: string; patientId: string; status: 'open' | 'closed'; registrationNo: string | null; lnmp: string | null; lnmpUncertain: boolean;
  edd: string | null; redd: string | null; gravida: number | null; paraBirths: number | null; paraLosses: number | null;
  heightCm: number | null; prePregnancyWeightKg: number | null; bookingWeightKg: number | null;
  colour: string | null; colourPhase: string | null; record: MotherRecord; version: number; createdAt: string; updatedAt: string;
  visits: Visit[]; colours: ColourChange[];
}
export interface ChildSummary { id: string; displayName: string; sex: 'L' | 'P'; dateOfBirth: string }
export interface Book { patientId: string; displayName: string; pregnancies: Pregnancy[]; children: ChildSummary[] }
export interface Birth {
  time?: string; placeType?: string; gestationWeeks?: number; birthType?: string; complications?: string[]; plurality?: string;
  apgar1?: number; apgar5?: number; apgar10?: number; birthWeightKg?: number; lengthCm?: number; headCm?: number;
  motherBloodGroup?: string; motherRhesus?: string; vitaminK?: boolean;
}
export interface Screening { g6pd?: string; tsh?: number; t4?: number; hearing?: { date?: string; test?: string; left?: string; right?: string }[] }
export interface Measurement {
  id: string; measuredOn: string; weightKg: number | null; lengthCm: number | null; standing: boolean; headCm: number | null;
  weightStatus: string | null; lengthStatus: string | null; bmiStatus: string | null;
}
export interface Immunisation { id: string; vaccineCode: string; givenOn: string; batchNo: string | null }
export interface Milestone { itemCode: string; achievedOn: string }
export interface ChildRecord {
  id: string; motherPatientId: string; pregnancyId: string | null; displayName: string; sex: 'L' | 'P'; dateOfBirth: string;
  region: string; record: { birth?: Birth; screening?: Screening }; version: number;
  measurements: Measurement[]; immunisations: Immunisation[]; milestones: Milestone[];
}

// ---------- code lists (same codes as RecordCatalogue.cs) ----------
const seq = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}_${String(i + 1).padStart(2, '0')}`);

export const CODES = {
  colours: ['red', 'yellow', 'green', 'white'],
  postnatalColours: ['red', 'yellow'],
  phases: ['antenatal', 'postnatal'],
  urine: ['nil', 'trace', 'p1', 'p2', 'p3'],
  presentation: ['cephalic', 'breech', 'oblique', 'transverse', 'palpable', 'not_palpable'],
  place: ['K', 'R'],
  conditions: ['diabetes', 'asthma', 'thalassaemia', 'hypertension', 'heart', 'thyroid', 'allergy', 'tb', 'cancer', 'psychiatric', 'anaemia'],
  familyConditions: ['diabetes', 'asthma', 'anaemia', 'hypertension', 'heart', 'thalassaemia', 'allergy', 'tb', 'psychiatric'],
  tetanus: ['dose1', 'dose2', 'booster', 'other'],
  outcome: ['live_birth', 'stillbirth', 'miscarriage', 'other'],
  deliveryType: ['spontaneous', 'instrumental', 'caesarean'],
  sex: ['L', 'P'],
  bloodGroup: ['A', 'B', 'AB', 'O'],
  rhesus: ['positive', 'negative'],
  bloodTest: ['syphilis', 'hiv', 'hepb', 'malaria'],
  testResult: ['reactive', 'non_reactive'],
  region: ['peninsular', 'sabah', 'sarawak'],
  birthPlace: ['home', 'clinic', 'hospital', 'birth_centre', 'abc', 'other'],
  birthType: ['normal', 'breech', 'forceps', 'vacuum', 'lscs'],
  birthComplication: ['fetal_distress', 'meconium', 'prom'],
  plurality: ['single', 'twin', 'multiple'],
  g6pd: ['normal', 'deficient'],
  hearingTest: ['oae', 'aabr', 'abr'],
  hearingResult: ['pass', 'refer'],
  weightStatus: ['normal', 'kbb', 'kbbt', 'mp'],
  lengthStatus: ['normal', 'b', 'bt', 'me'],
  bmiStatus: ['normal', 's', 'st', 'rlbb', 'lbb'],
} as const;

/** Section 17 (antenatal) and 28 (postnatal) checklists. The book's wording is shown by item number until it is typed in from the book. */
export const FACTORS: Record<string, string[]> = {
  'antenatal:red': seq('an_red', 16), 'antenatal:yellow': seq('an_yellow', 20), 'antenatal:green': seq('an_green', 24),
  'antenatal:white': seq('an_white', 5), 'postnatal:red': seq('pn_red', 14), 'postnatal:yellow': seq('pn_yellow', 11),
};

/** National immunisation schedule in the child record. Age in months; null when the book's text gives none. */
export const VACCINES: { code: string; ageMonths: number | null; region: string | null }[] = [
  { code: 'bcg', ageMonths: 0, region: null }, { code: 'hepb1', ageMonths: 0, region: null },
  { code: 'hexa1', ageMonths: 2, region: null }, { code: 'hexa2', ageMonths: 3, region: null },
  { code: 'hexa3', ageMonths: 5, region: null }, { code: 'hexa4', ageMonths: 18, region: null },
  { code: 'pcv1', ageMonths: 4, region: null }, { code: 'pcv2', ageMonths: 6, region: null }, { code: 'pcv3', ageMonths: 15, region: null },
  { code: 'mmr1', ageMonths: 9, region: null }, { code: 'mmr2', ageMonths: 12, region: null },
  { code: 'je1', ageMonths: 9, region: 'sarawak' }, { code: 'je2', ageMonths: 21, region: 'sarawak' },
  { code: 'measles_sabah', ageMonths: null, region: 'sabah' },
];

/** Developmental milestones with the book's age range in months. */
export const MILESTONES: { code: string; from: number; to: number }[] = [
  { code: 'smile', from: 0, to: 2 }, { code: 'head_control', from: 1.5, to: 5 }, { code: 'roll', from: 2.5, to: 5 },
  { code: 'reach', from: 3, to: 5 }, { code: 'turn_to_sound', from: 3.5, to: 8 }, { code: 'sit', from: 5, to: 8 },
  { code: 'pincer', from: 7, to: 10.5 }, { code: 'papa_mama', from: 9.5, to: 13.5 }, { code: 'walk_steps', from: 11.5, to: 14.5 },
  { code: 'cup', from: 10, to: 16.5 }, { code: 'scribble', from: 12, to: 24.5 }, { code: 'two_words', from: 14, to: 26 },
  { code: 'kick_ball', from: 15, to: 24 }, { code: 'undress', from: 14, to: 22 }, { code: 'follow_instructions', from: 15, to: 33 },
  { code: 'dress', from: 20, to: 36 }, { code: 'jump', from: 20.5, to: 36 }, { code: 'interactive_play', from: 20, to: 42 },
  { code: 'draw_circle', from: 27, to: 39 },
];

// ---------- labels: [English, Malay] ----------
export const REC: Record<string, readonly [string, string]> = {
  'title': ['Health records', 'Rekod kesihatan'],
  'find': ['Find a mother to open her records.', 'Cari ibu untuk membuka rekodnya.'],
  'open': ['Open records', 'Buka rekod'],
  'back': ['Back to search', 'Kembali ke carian'],
  'loading.failed': ['The records could not be loaded.', 'Rekod tidak dapat dimuatkan.'],
  'save': ['Save', 'Simpan'],
  'saved': ['Saved.', 'Disimpan.'],
  'save.failed': ['Could not save. Check the values and try again.', 'Tidak dapat disimpan. Semak nilai dan cuba lagi.'],
  'stale': ['Someone else changed this record. It has been reloaded; make your change again.', 'Rekod ini telah diubah oleh orang lain. Ia telah dimuat semula; buat perubahan anda sekali lagi.'],
  'add': ['Add', 'Tambah'],
  'cancel': ['Cancel', 'Batal'],
  'remove': ['Remove', 'Buang'],
  'none': ['None recorded yet.', 'Belum direkodkan.'],
  'yes': ['Yes', 'Ya'],
  'no': ['No', 'Tidak'],
  'unknown': ['Not recorded', 'Tiada rekod'],
  'readonly': ['Read only. Your clinic updates this record.', 'Baca sahaja. Klinik anda mengemas kini rekod ini.'],
  'synthetic': ['Demo record with invented values.', 'Rekod demo dengan nilai rekaan.'],

  'tab.mother': ['Mother', 'Ibu'],
  'tab.visits': ['Visits', 'Lawatan'],
  'tab.colour': ['Colour code', 'Kod warna'],
  'tab.children': ['Children', 'Anak'],

  'preg.none': ['No pregnancy record yet.', 'Belum ada rekod kandungan.'],
  'preg.start': ['Start pregnancy record', 'Mula rekod kandungan'],
  'preg.closed': ['Closed record', 'Rekod ditutup'],
  'preg.close': ['Close this record', 'Tutup rekod ini'],
  'preg.close.confirm': ['Close this pregnancy record? It becomes read only.', 'Tutup rekod kandungan ini? Ia akan menjadi baca sahaja.'],
  'preg.header': ['Mother details (section 1)', 'Maklumat ibu (bahagian 1)'],
  'preg.registrationNo': ['Registration no.', 'No. pendaftaran'],
  'preg.lnmp': ['LNMP (THA)', 'THA'],
  'preg.lnmpUncertain': ['Only month and year known', 'Hanya bulan dan tahun diketahui'],
  'preg.edd': ['EDD (TAL)', 'TAL'],
  'preg.edd.suggest': ['Suggested from LNMP: {date}', 'Cadangan dari THA: {date}'],
  'preg.edd.use': ['Use suggestion', 'Guna cadangan'],
  'preg.redd': ['Revised EDD (REDD)', 'TAL disemak (REDD)'],
  'preg.gravida': ['Gravida', 'Gravida'],
  'preg.paraBirths': ['Para', 'Para'],
  'preg.paraLosses': ['Miscarriages (+)', 'Keguguran (+)'],
  'preg.height': ['Height (cm)', 'Tinggi (cm)'],
  'preg.prePregnancyWeight': ['Weight before pregnancy (kg)', 'Berat sebelum hamil (kg)'],
  'preg.bookingWeight': ['Weight at booking (kg)', 'Berat semasa daftar (kg)'],
  'preg.weeksToday': ['{weeks}/52 weeks today', '{weeks}/52 minggu hari ini'],
  'preg.bmi': ['BMI before pregnancy {bmi}', 'BMI sebelum hamil {bmi}'],
  'preg.gwg': ['Suggested total gain {from} to {to} kg (IOM 2009)', 'Cadangan jumlah kenaikan {from} hingga {to} kg (IOM 2009)'],
  'preg.gained': ['Gained {kg} kg so far', 'Naik {kg} kg setakat ini'],

  'sec.previous': ['Previous pregnancies (section 2)', 'Perihal kandungan lalu (bahagian 2)'],
  'sec.history': ['Health and family history (section 3)', 'Riwayat kesihatan ibu dan keluarga (bahagian 3)'],
  'sec.tetanus': ['Tetanus doses', 'Suntikan tetanus'],
  'sec.blood': ['Blood test results (section 5)', 'Keputusan ujian darah (bahagian 5)'],
  'sec.ogtt': ['OGTT results', 'Keputusan OGTT'],
  'sec.ultrasound': ['Ultrasound', 'Ultrabunyi'],

  'f.year': ['Year', 'Tahun'], 'f.outcome': ['Outcome', 'Hasil'], 'f.gestationWeeks': ['Weeks', 'Minggu'],
  'f.deliveryType': ['Delivery', 'Cara bersalin'], 'f.place': ['Place and attendant', 'Tempat dan penyambut'], 'f.sex': ['Sex', 'Jantina'],
  'f.birthWeightKg': ['Birth weight (kg)', 'Berat lahir (kg)'], 'f.complications': ['Complications', 'Komplikasi'], 'f.babyNow': ['Child now', 'Keadaan anak kini'],
  'f.menstrualDays': ['Period length (days)', 'Tempoh haid (hari)'], 'f.cycleDays': ['Cycle (days)', 'Kitaran (hari)'],
  'f.fpUsed': ['Used family planning', 'Mengamalkan perancang keluarga'], 'f.fpMethod': ['Method', 'Kaedah'], 'f.fpMonths': ['Months used', 'Tempoh (bulan)'],
  'f.smokingMother': ['Mother smokes', 'Ibu merokok'], 'f.smokingHusband': ['Husband smokes', 'Suami merokok'],
  'f.conditions': ['Mother has', 'Ibu menghidap'], 'f.conditionsOther': ['Other conditions', 'Penyakit lain'],
  'f.familyConditions': ['Family history', 'Sejarah keluarga'], 'f.familyOther': ['Other family history', 'Sejarah keluarga lain'],
  'f.tbCough': ['Cough over 2 weeks', 'Batuk lebih 2 minggu'],
  'f.dose': ['Dose', 'Dos'], 'f.date': ['Date', 'Tarikh'], 'f.batchNo': ['Batch no.', 'No. kelompok'], 'f.expiryDate': ['Expiry', 'Tarikh luput'],
  'f.bloodGroup': ['Blood group', 'Kumpulan darah'], 'f.rhesus': ['Rhesus', 'Rhesus'], 'f.test': ['Test', 'Ujian'], 'f.result': ['Result', 'Keputusan'],
  'f.fasting': ['Fasting (mmol/L)', 'Berpuasa (mmol/L)'], 'f.twoHour': ['2 hours (mmol/L)', '2 jam (mmol/L)'],
  'f.findings': ['Findings', 'Penemuan'], 'f.preferredPlace': ['Preferred delivery place', 'Tempat bersalin pilihan'],

  'visit.add': ['Add visit', 'Tambah lawatan'],
  'visit.edit': ['Edit', 'Ubah'],
  'visit.date': ['Date', 'Tarikh'], 'visit.place': ['Place', 'Tempat'], 'visit.weeks': ['POA (weeks)', 'Tempoh hamil (minggu)'],
  'visit.weight': ['Weight (kg)', 'Berat (kg)'], 'visit.bp': ['BP (mmHg)', 'TD (mmHg)'], 'visit.bpSys': ['Systolic', 'Sistolik'],
  'visit.bpDia': ['Diastolic', 'Diastolik'], 'visit.pulse': ['Pulse', 'Nadi'], 'visit.oedema': ['Oedema', 'Edema'],
  'visit.urineProtein': ['Urine albumin', 'Albumin air kencing'], 'visit.urineSugar': ['Urine sugar', 'Gula air kencing'],
  'visit.hb': ['Hb (g/dL)', 'Hb (g/dL)'], 'visit.fundal': ['Fundal height (cm)', 'Tinggi fundus (cm)'],
  'visit.presentation': ['Presentation', 'Kedudukan'], 'visit.fhr': ['Fetal heart (bpm)', 'Denyutan jantung janin (bpm)'],
  'visit.movement': ['Fetal movement', 'Pergerakan janin'], 'visit.notes': ['Problems and treatment', 'Masalah dan rawatan'],
  'visit.next': ['Next appointment', 'Temujanji berikut'],
  'visit.flag': ['Outside the usual range', 'Di luar julat biasa'],

  'colour.current': ['Current colour code', 'Kod warna semasa'],
  'colour.none': ['No colour code set.', 'Tiada kod warna.'],
  'colour.set': ['Set colour code', 'Tetapkan kod warna'],
  'colour.phase': ['Stage', 'Peringkat'],
  'colour.pick': ['Colour', 'Warna'],
  'colour.factors': ['Factors ticked from the book', 'Faktor yang ditanda dari buku'],
  'colour.note': ['Note', 'Catatan'],
  'colour.staffOnly': ['Staff choose the colour from the book checklist. The app never picks one.', 'Kakitangan memilih warna dari senarai semak buku. Aplikasi tidak memilih warna.'],
  'colour.history': ['History', 'Sejarah'],
  'factor': ['{colour} list item {n}', 'Senarai {colour} item {n}'],

  'child.none': ['No child record yet.', 'Belum ada rekod anak.'],
  'child.add': ['Add child record', 'Tambah rekod anak'],
  'child.name': ['Child name', 'Nama anak'], 'child.sex': ['Sex', 'Jantina'], 'child.dob': ['Date of birth', 'Tarikh lahir'],
  'child.region': ['Region (for regional vaccines)', 'Wilayah (untuk vaksin wilayah)'],
  'child.age': ['{months} months old', 'Umur {months} bulan'],
  'child.birth': ['Birth record', 'Rekod kelahiran'], 'child.screening': ['Newborn screening', 'Saringan bayi baru lahir'],
  'child.growth': ['Growth', 'Pertumbuhan'], 'child.immunisation': ['Immunisation', 'Imunisasi'], 'child.milestones': ['Development milestones', 'Perkembangan'],
  'child.time': ['Time of birth', 'Masa lahir'], 'child.placeType': ['Place of birth', 'Tempat lahir'], 'child.birthType': ['Type of birth', 'Jenis kelahiran'],
  'child.birthComplications': ['Complications', 'Komplikasi'], 'child.plurality': ['Plurality', 'Bilangan kelahiran'],
  'child.apgar': ['Apgar 1, 5, 10 min', 'Apgar 1, 5, 10 min'], 'child.length': ['Length (cm)', 'Panjang (cm)'], 'child.head': ['Head (cm)', 'Lilitan kepala (cm)'],
  'child.weight': ['Weight (kg)', 'Berat (kg)'], 'child.vitaminK': ['Vitamin K given', 'Vitamin K diberi'],
  'child.motherBlood': ["Mother's blood group", 'Kumpulan darah ibu'],
  'child.g6pd': ['G6PD', 'G6PD'], 'child.tsh': ['TSH', 'TSH'], 'child.t4': ['T4', 'T4'], 'child.hearing': ['Hearing', 'Pendengaran'],
  'child.left': ['Left ear', 'Telinga kiri'], 'child.right': ['Right ear', 'Telinga kanan'],
  'child.standing': ['Measured standing', 'Diukur berdiri'],
  'child.standingNote': ['Under 2 years measured standing: add 0.7 cm when plotting.', 'Bawah 2 tahun diukur berdiri: tambah 0.7 cm semasa memplot.'],
  'child.bmi': ['BMI', 'BMI'],
  'child.weightStatus': ['Weight status', 'Status berat'], 'child.lengthStatus': ['Length status', 'Status panjang'], 'child.bmiStatus': ['BMI status', 'Status BMI'],
  'child.addMeasurement': ['Add measurement', 'Tambah ukuran'],
  'chart.tab.weight': ['Weight', 'Berat'], 'chart.tab.length': ['Length/height', 'Panjang/tinggi'], 'chart.tab.head': ['Head', 'Kepala'],
  'chart.weight': ['Weight-for-age ({edition})', 'Berat mengikut umur ({edition})'],
  'chart.length': ['Length/height-for-age ({edition})', 'Panjang/tinggi mengikut umur ({edition})'],
  'chart.head': ['Head circumference-for-age ({edition})', 'Lilitan kepala mengikut umur ({edition})'],
  'chart.boys': ['boys', 'lelaki'], 'chart.girls': ['girls', 'perempuan'],
  'chart.months': ['Age (months)', 'Umur (bulan)'], 'chart.kg': ['kg', 'kg'], 'chart.cm': ['cm', 'cm'],
  'chart.pick': ['Chart to show', 'Carta dipaparkan'],
  'chart.note': ['Lines are the WHO Child Growth Standards: the median (0) and 2 and 3 SD either side. For reference only; the nurse sets each status.', 'Garisan ialah Piawaian Pertumbuhan Kanak-kanak WHO: median (0) serta 2 dan 3 SP di kedua-dua belah. Untuk rujukan sahaja; jururawat menetapkan setiap status.'],
  'chart.adjusted': ['Hollow dot: a standing height before 2 years is plotted 0.7 cm higher, or a lying length from 2 years 0.7 cm lower (WHO).', 'Titik berongga: tinggi berdiri sebelum 2 tahun diplot 0.7 cm lebih tinggi, atau panjang baring dari 2 tahun 0.7 cm lebih rendah (WHO).'],
  'chart.none': ['No measurements to plot yet.', 'Belum ada ukuran untuk diplot.'],
  'chart.summary': ['{count} measurements plotted. Latest {value} {unit} on {date}.', '{count} ukuran diplot. Terkini {value} {unit} pada {date}.'],
  'chart.past60': ['Measurements after 5 years are not plotted, because the WHO standards end at 5 years.', 'Ukuran selepas 5 tahun tidak diplot, kerana piawaian WHO berakhir pada umur 5 tahun.'],
  'print.button': ['Print book', 'Cetak buku'],
  'print.title': ['Mother and child health record', 'Rekod kesihatan ibu dan anak'],
  'print.printed': ['Printed {date}', 'Dicetak {date}'],
  'print.notMoh': ['Prototype for demonstration. Not approved by the Ministry of Health (MOH). Invented demo data only.', 'Prototaip untuk demonstrasi. Tidak diluluskan oleh Kementerian Kesihatan Malaysia (KKM). Data demo rekaan sahaja.'],
  'print.latest': ['Latest measurement', 'Ukuran terkini'], 'print.doses': ['Doses given', 'Dos diberi'],
  'print.born': ['Born {date}', 'Lahir {date}'],
  'child.due': ['Due {date}', 'Perlu {date}'], 'child.dueAge': ['At {months} months', 'Pada umur {months} bulan'],
  'child.given': ['Given {date}', 'Diberi {date}'], 'child.record': ['Record dose', 'Rekod dos'],
  'child.typical': ['Usually {from} to {to} months', 'Biasanya {from} hingga {to} bulan'],
  'child.achieved': ['Reached {date}', 'Dicapai {date}'], 'child.markReached': ['Save date reached', 'Simpan tarikh dicapai'],
  'child.milestoneParent': ['You fill in the date your child reached each one.', 'Anda isikan tarikh anak anda mencapai setiap satu.'],
  'child.milestoneStaff': ['Parents fill these in the mother app.', 'Ibu bapa mengisi ini dalam aplikasi ibu.'],

  // code labels
  'colour.red': ['Red', 'Merah'], 'colour.yellow': ['Yellow', 'Kuning'], 'colour.green': ['Green', 'Hijau'], 'colour.white': ['White', 'Putih'],
  'phase.antenatal': ['Antenatal', 'Antenatal'], 'phase.postnatal': ['Postnatal', 'Posnatal'],
  'urine.nil': ['Nil', 'Nil'], 'urine.trace': ['Trace', 'Kesan'], 'urine.p1': ['+', '+'], 'urine.p2': ['++', '++'], 'urine.p3': ['+++', '+++'],
  'presentation.cephalic': ['Cephalic', 'Sefalik'], 'presentation.breech': ['Breech', 'Songsang'], 'presentation.oblique': ['Oblique', 'Oblik'],
  'presentation.transverse': ['Transverse', 'Melintang'], 'presentation.palpable': ['Palpable', 'Boleh diraba'], 'presentation.not_palpable': ['Not palpable', 'Tidak boleh diraba'],
  'place.K': ['Clinic (LK)', 'Klinik (LK)'], 'place.R': ['Home (LR)', 'Rumah (LR)'],
  'condition.diabetes': ['Diabetes', 'Kencing manis'], 'condition.asthma': ['Asthma', 'Asma'], 'condition.thalassaemia': ['Thalassaemia', 'Talasemia'],
  'condition.hypertension': ['High blood pressure', 'Darah tinggi'], 'condition.heart': ['Heart disease', 'Penyakit jantung'], 'condition.thyroid': ['Thyroid', 'Tiroid'],
  'condition.allergy': ['Allergy', 'Alahan'], 'condition.tb': ['Tuberculosis', 'Batuk kering (TB)'], 'condition.cancer': ['Cancer', 'Kanser'],
  'condition.psychiatric': ['Mental health', 'Kesihatan mental'], 'condition.anaemia': ['Anaemia', 'Anemia'],
  'tetanus.dose1': ['Dose 1', 'Dos 1'], 'tetanus.dose2': ['Dose 2', 'Dos 2'], 'tetanus.booster': ['Booster', 'Penggalak'], 'tetanus.other': ['Other', 'Lain-lain'],
  'outcome.live_birth': ['Live birth', 'Lahir hidup'], 'outcome.stillbirth': ['Stillbirth', 'Lahir mati'], 'outcome.miscarriage': ['Miscarriage', 'Keguguran'], 'outcome.other': ['Other', 'Lain-lain'],
  'deliveryType.spontaneous': ['Spontaneous', 'Spontan'], 'deliveryType.instrumental': ['Instrumental', 'Berbantu alat'], 'deliveryType.caesarean': ['Caesarean', 'Pembedahan caesarean'],
  'sex.L': ['Boy (L)', 'Lelaki (L)'], 'sex.P': ['Girl (P)', 'Perempuan (P)'],
  'bloodGroup.A': ['A', 'A'], 'bloodGroup.B': ['B', 'B'], 'bloodGroup.AB': ['AB', 'AB'], 'bloodGroup.O': ['O', 'O'],
  'rhesus.positive': ['Positive', 'Positif'], 'rhesus.negative': ['Negative', 'Negatif'],
  'bloodTest.syphilis': ['Syphilis (VDRL)', 'Sifilis (VDRL)'], 'bloodTest.hiv': ['HIV', 'HIV'], 'bloodTest.hepb': ['Hepatitis B', 'Hepatitis B'], 'bloodTest.malaria': ['Malaria (BFMP)', 'Malaria (BFMP)'],
  'testResult.reactive': ['Reactive', 'Reaktif'], 'testResult.non_reactive': ['Non reactive', 'Tidak reaktif'],
  'region.peninsular': ['Peninsular Malaysia', 'Semenanjung Malaysia'], 'region.sabah': ['Sabah', 'Sabah'], 'region.sarawak': ['Sarawak', 'Sarawak'],
  'birthPlace.home': ['Home', 'Rumah'], 'birthPlace.clinic': ['Clinic', 'Klinik'], 'birthPlace.hospital': ['Hospital', 'Hospital'],
  'birthPlace.birth_centre': ['Birth centre', 'Pusat bersalin'], 'birthPlace.abc': ['Alternative birthing centre', 'Pusat bersalin alternatif'], 'birthPlace.other': ['Other', 'Lain-lain'],
  'birthType.normal': ['Normal', 'Normal'], 'birthType.breech': ['Breech', 'Songsang'], 'birthType.forceps': ['Forceps', 'Forsep'],
  'birthType.vacuum': ['Vacuum', 'Vakum'], 'birthType.lscs': ['Caesarean (LSCS)', 'Caesarean (LSCS)'],
  'birthComplication.fetal_distress': ['Fetal distress', 'Fetal distres'], 'birthComplication.meconium': ['Meconium stained liquor', 'Air ketuban bermekonium'], 'birthComplication.prom': ['Early rupture of membranes', 'Pecah ketuban awal'],
  'plurality.single': ['Single', 'Tunggal'], 'plurality.twin': ['Twins', 'Kembar dua'], 'plurality.multiple': ['More than two', 'Lebih dari dua'],
  'g6pd.normal': ['Normal', 'Normal'], 'g6pd.deficient': ['Deficient', 'Kekurangan'],
  'hearingTest.oae': ['OAE', 'OAE'], 'hearingTest.aabr': ['AABR', 'AABR'], 'hearingTest.abr': ['ABR', 'ABR'],
  'hearingResult.pass': ['Pass', 'Lulus'], 'hearingResult.refer': ['Refer', 'Rujuk'],
  'weightStatus.normal': ['Normal', 'Normal'], 'weightStatus.kbb': ['Underweight (KBB)', 'Kurang berat badan (KBB)'],
  'weightStatus.kbbt': ['Severely underweight (KBBT)', 'Kurang berat badan teruk (KBBT)'], 'weightStatus.mp': ['Risk of overweight (MP)', 'Risiko berat berlebihan (MP)'],
  'lengthStatus.normal': ['Normal', 'Normal'], 'lengthStatus.b': ['Stunted (B)', 'Bantut (B)'], 'lengthStatus.bt': ['Severely stunted (BT)', 'Bantut teruk (BT)'], 'lengthStatus.me': ['Very tall (ME)', 'Sangat tinggi (ME)'],
  'bmiStatus.normal': ['Normal', 'Normal'], 'bmiStatus.s': ['Wasted (S)', 'Susut (S)'], 'bmiStatus.st': ['Severely wasted (ST)', 'Susut teruk (ST)'],
  'bmiStatus.rlbb': ['Risk of overweight (RLBB)', 'Risiko lebih berat badan (RLBB)'], 'bmiStatus.lbb': ['Overweight (LBB)', 'Lebih berat badan (LBB)'],
  'vaccine.bcg': ['BCG', 'BCG'], 'vaccine.hepb1': ['Hepatitis B dose 1', 'Hepatitis B dos 1'],
  'vaccine.hexa1': ['DTaP-IPV-HepB-Hib dose 1', 'DTaP-IPV-HepB-Hib dos 1'], 'vaccine.hexa2': ['DTaP-IPV-HepB-Hib dose 2', 'DTaP-IPV-HepB-Hib dos 2'],
  'vaccine.hexa3': ['DTaP-IPV-HepB-Hib dose 3', 'DTaP-IPV-HepB-Hib dos 3'], 'vaccine.hexa4': ['DTaP-IPV-HepB-Hib booster', 'DTaP-IPV-HepB-Hib penggalak'],
  'vaccine.pcv1': ['Pneumococcal dose 1', 'Pneumokokal dos 1'], 'vaccine.pcv2': ['Pneumococcal dose 2', 'Pneumokokal dos 2'], 'vaccine.pcv3': ['Pneumococcal booster', 'Pneumokokal penggalak'],
  'vaccine.mmr1': ['MMR dose 1', 'MMR dos 1'], 'vaccine.mmr2': ['MMR dose 2', 'MMR dos 2'],
  'vaccine.je1': ['Japanese encephalitis dose 1 (Sarawak)', 'Japanese encephalitis dos 1 (Sarawak)'], 'vaccine.je2': ['Japanese encephalitis dose 2 (Sarawak)', 'Japanese encephalitis dos 2 (Sarawak)'],
  'vaccine.measles_sabah': ['Measles (Sabah)', 'Campak (Sabah)'],
  'milestone.smile': ['Smiles back', 'Senyum apabila diagah'], 'milestone.head_control': ['Holds head steady', 'Mengawal kepala'],
  'milestone.roll': ['Rolls over', 'Meniarap'], 'milestone.reach': ['Reaches for objects', 'Mencapai objek'],
  'milestone.turn_to_sound': ['Turns to sounds', 'Menoleh ke arah bunyi'], 'milestone.sit': ['Sits without support', 'Duduk tanpa sokongan'],
  'milestone.pincer': ['Picks up small things with finger and thumb', 'Mengutip benda kecil dengan jari dan ibu jari'],
  'milestone.papa_mama': ['Says papa or mama', 'Menyebut papa atau mama'], 'milestone.walk_steps': ['Takes a few steps alone', 'Berjalan beberapa langkah sendiri'],
  'milestone.cup': ['Drinks from a cup', 'Minum dari cawan'], 'milestone.scribble': ['Scribbles', 'Menconteng'],
  'milestone.two_words': ['Joins two words', 'Menyambung dua perkataan'], 'milestone.kick_ball': ['Kicks a ball', 'Menendang bola'],
  'milestone.undress': ['Takes off clothes', 'Menanggalkan pakaian'], 'milestone.follow_instructions': ['Follows simple instructions', 'Mengikut arahan mudah'],
  'milestone.dress': ['Puts on clothes', 'Memakai pakaian'], 'milestone.jump': ['Jumps with both feet', 'Melompat dengan dua kaki'],
  'milestone.interactive_play': ['Plays with other children', 'Bermain dengan kanak-kanak lain'], 'milestone.draw_circle': ['Draws a circle', 'Melukis bulatan'],
};

/** Label in the current language; {name} placeholders are filled from params. Unknown keys return the key. */
export function rt(lang: RecLang, key: string, params?: Record<string, string | number>): string {
  const pair = REC[key];
  const s = pair ? pair[lang === 'ms' ? 1 : 0] : key;
  return params ? s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? '')) : s;
}

/** Label for a factor code such as an_yellow_03. */
export function factorLabel(lang: RecLang, code: string): string {
  const m = /^(an|pn)_(red|yellow|green|white)_(\d+)$/.exec(code);
  if (!m) return code;
  return rt(lang, 'factor', { colour: rt(lang, `colour.${m[2]}`), n: Number(m[3]) });
}

// ---------- dates and numbers (pure, no time zone surprises: dates are yyyy-MM-dd) ----------
const DAY = 86_400_000;
const utc = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
export const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Today in Malaysia (UTC+8, no daylight saving) as yyyy-MM-dd. */
export function todayMy(now: Date = new Date()): string { return iso(now.getTime() + 8 * 3_600_000); }

export function addDays(d: string, n: number): string { return iso(utc(d) + n * DAY); }

/** Naegele's rule as the book uses it: EDD = LNMP + 280 days. The nurse confirms it. */
export function suggestEdd(lnmp: string): string { return addDays(lnmp, 280); }

/** Completed weeks from LNMP to a date (the book writes it as weeks/52). */
export function gestationWeeks(lnmp: string, on: string): number { return Math.floor((utc(on) - utc(lnmp)) / DAY / 7); }

/** BMI to one decimal, or null. */
export function bmi(weightKg: number | null | undefined, heightCm: number | null | undefined): number | null {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

/** IOM 2009 total weight gain range for a single pregnancy, by pre-pregnancy BMI (guide section 13). */
export function gwgRange(preBmi: number | null): [number, number] | null {
  if (preBmi === null) return null;
  if (preBmi < 18.5) return [12.5, 18];
  if (preBmi < 25) return [11.5, 16];
  if (preBmi < 30) return [7, 11.5];
  return [5, 9];
}

/** OGTT is outside the guide's normal range when fasting is 5.1 or more, or 2 hours is 7.8 or more (mmol/L). */
export function ogttOutside(o: Ogtt): boolean {
  return (o.fastingMmol ?? 0) >= 5.1 || (o.twoHourMmol ?? 0) >= 7.8;
}

/** Urine albumin or sugar of + or more. */
export function urinePositive(code: string | null | undefined): boolean { return code === 'p1' || code === 'p2' || code === 'p3'; }

/** Whole months from date of birth to a date. */
export function ageMonths(dob: string, on: string): number {
  const [y1, m1, d1] = dob.split('-').map(Number);
  const [y2, m2, d2] = on.split('-').map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}

/** Date a vaccine is due: date of birth plus the schedule's months (same day of month, clamped to the month's end). */
export function dueDate(dob: string, months: number): string {
  const [y, m, d] = dob.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return iso(target.getTime());
}

/** The vaccines a child's record shows: the national list plus the child's own region. */
export function vaccinesFor(region: string): typeof VACCINES { return VACCINES.filter(v => v.region === null || v.region === region); }

/** Deep copy with blank strings turned into null, so the API never gets "" for a date, a code or a number. */
export function clean<T>(v: T): T {
  if (typeof v === 'string') return (v.trim() === '' ? null : v.trim()) as T;
  if (Array.isArray(v)) return v.map(x => clean(x)) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) as T;
  return v;
}

/** Deep copy for a form draft. */
export const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v ?? null));
