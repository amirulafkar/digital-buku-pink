// Test sign-in: username "test", password "test" opens the staff screens with made-up data.
// Everything happens in this browser tab. No call reaches the API and no real record is read or changed.
// It exists so the screens can be seen while the hosted database is not connected. Remove it before any real use.
import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';

const today = new Date().toISOString().slice(0, 10);
const at = (h: number, m: number) => `${today}T${String(h - 8).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`;
const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
const jwt = `${b64({ alg: 'none' })}.${b64({ exp: Math.floor(Date.now() / 1000) + 86400 })}.demo`;

const entries = [
  { id: 'q1', queueNo: 'A001', displayName: 'Siti (demo)', walkInName: null, status: 'in_room', roomId: 'r1', staffId: 'n1', urgent: false, urgentReason: null, source: 'qr', checkedInAt: at(8, 12) },
  { id: 'q2', queueNo: 'A002', displayName: 'Dewi (demo)', walkInName: null, status: 'called', roomId: null, staffId: null, urgent: false, urgentReason: null, source: 'qr', checkedInAt: at(8, 20) },
  { id: 'q5', queueNo: 'A005', displayName: null, walkInName: 'Nurul (walk-in demo)', status: 'waiting', roomId: null, staffId: null, urgent: true, urgentReason: 'accessibility_need', source: 'staff', checkedInAt: at(8, 41) },
  { id: 'q6', queueNo: 'A006', displayName: null, walkInName: 'Hana (walk-in demo)', status: 'waiting', roomId: null, staffId: null, urgent: false, urgentReason: null, source: 'staff', checkedInAt: at(8, 47) },
  { id: 'q7', queueNo: 'A007', displayName: 'Mei Ling (demo)', walkInName: null, status: 'waiting', roomId: null, staffId: null, urgent: false, urgentReason: null, source: 'qr', checkedInAt: at(8, 55) },
  { id: 'q3', queueNo: 'A003', displayName: 'Priya (demo)', walkInName: null, status: 'completed', roomId: 'r2', staffId: 'n1', urgent: false, urgentReason: null, source: 'qr', checkedInAt: at(8, 25) },
  { id: 'q4', queueNo: 'A004', displayName: 'Aisyah (demo)', walkInName: null, status: 'missed', roomId: null, staffId: null, urgent: false, urgentReason: null, source: 'qr', checkedInAt: at(8, 30) },
];
const hits = [
  { id: 'p1', displayName: 'Siti (demo)', todayAppointment: { time: '09:00', type: 'antenatal' } },
  { id: 'p2', displayName: 'Siti Aminah (demo)', todayAppointment: null },
  { id: 'p3', displayName: 'Sity Nur (demo)', todayAppointment: { time: '10:30', type: 'child' } },
];
const days = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const codes = [
  { id: 'c1', patientDisplayName: 'Priya (demo)', issuedAt: days(0), expiresAt: days(-1), status: 'unused' },
  { id: 'c2', patientDisplayName: 'Dewi (demo)', issuedAt: days(2), expiresAt: days(1), status: 'used' },
  { id: 'c3', patientDisplayName: 'Mei Ling (demo)', issuedAt: days(5), expiresAt: days(4), status: 'expired' },
];
const v = (d: string, w: number, kg: number, sys: number, dia: number, fh: number) =>
  ({ id: 'v' + d, visitDate: d, place: 'KK Demo', gestationWeeks: w, weightKg: kg, bpSystolic: sys, bpDiastolic: dia, pulse: 82, oedema: false, urineProtein: 'nil', urineSugar: 'nil', hbGdl: 11.8, fundalHeightCm: fh, presentation: w > 30 ? 'cephalic' : null, fetalHeartRate: 142, fetalMovement: true, notes: null, nextAppointment: null });
const book = {
  patientId: 'p1', displayName: 'Siti (demo)', children: [{ id: 'k1', displayName: 'Adam (demo)', sex: 'L', dateOfBirth: '2025-03-02' }],
  pregnancies: [{
    id: 'g1', patientId: 'p1', status: 'open', registrationNo: 'DEMO-0001', lnmp: '2026-05-20', lnmpUncertain: false, edd: '2027-02-24', redd: null,
    gravida: 2, paraBirths: 1, paraLosses: 0, heightCm: 156, prePregnancyWeightKg: 54, bookingWeightKg: 55.2, colour: 'green', colourPhase: 'antenatal',
    record: { bloodTests: { bloodGroup: 'O', rhesus: 'positive' } }, version: 3, createdAt: days(150), updatedAt: days(3),
    visits: [v('2026-07-15', 8, 55.2, 110, 70, 0), v('2026-09-10', 16, 57.0, 112, 72, 16), v('2026-11-05', 24, 60.1, 116, 74, 24), v('2026-12-15', 30, 62.4, 118, 76, 29)],
    colours: [{ id: 'cc1', phase: 'antenatal', colour: 'green', factors: [], note: null, createdAt: days(150) }],
  }],
};
const child = {
  id: 'k1', motherPatientId: 'p1', pregnancyId: null, displayName: 'Adam (demo)', sex: 'L', dateOfBirth: '2025-03-02', region: 'other',
  record: { birth: { birthWeightKg: 3.1, lengthCm: 49, headCm: 34 } }, version: 1, milestones: [],
  measurements: [['2025-03-02', 3.1, 49, 34], ['2025-06-02', 6.2, 61, 40], ['2025-09-02', 7.9, 67.5, 43], ['2026-03-02', 9.6, 75, 45.5], ['2026-09-02', 11.0, 82, 47]]
    .map(([d, w, l, h], i) => ({ id: 'm' + i, measuredOn: d, weightKg: w, lengthCm: l, standing: false, headCm: h, weightStatus: null, lengthStatus: null, bmiStatus: null })),
  immunisations: [{ id: 'i1', vaccineCode: 'BCG', givenOn: '2025-03-02', batchNo: null }],
};

const ok = (body: unknown) => of(new HttpResponse({ status: 200, body })).pipe(delay(120));

const FLAG = 'dbp.test';
export const TEST_USER = 'test';
export const TEST_PASSWORD = 'test';

/** True while this tab is signed in with the test sign-in. */
export const isTestSession = () => sessionStorage.getItem(FLAG) === '1';

export const testLoginInterceptor: HttpInterceptorFn = (req, next) => {
  const u = req.url;
  if (!u.includes('/api/')) return next(req);
  if (u.endsWith('/auth/login')) {
    const b = req.body as { identifier?: string; password?: string } | null;
    if (b?.identifier?.trim() !== TEST_USER || b?.password !== TEST_PASSWORD) return next(req);
    sessionStorage.setItem(FLAG, '1');
    return ok({ accessToken: jwt, refreshToken: 'test', expiresIn: 86400, role: 'nurse' });
  }
  if (!isTestSession()) return next(req);
  if (u.endsWith('/auth/refresh')) return ok({ accessToken: jwt, refreshToken: 'test', expiresIn: 86400, role: 'nurse' });
  if (u.endsWith('/auth/logout')) { sessionStorage.removeItem(FLAG); return ok({}); }
  if (u.endsWith('/staff/queue')) return ok({ queueDate: today, entries });
  if (u.endsWith('/staff/rooms')) return ok([{ id: 'r1', name: 'Room 1' }, { id: 'r2', name: 'Room 2' }, { id: 'r3', name: 'Room 3' }]);
  if (u.endsWith('/staff/nurses')) return ok([{ id: 'n1', displayName: 'Aini (demo)' }, { id: 'n2', displayName: 'Rina (demo)' }]);
  if (u.endsWith('/patients/search')) return ok(hits);
  if (u.endsWith('/activation-codes') && req.method === 'GET') return ok(codes);
  if (u.endsWith('/activation-codes')) return ok({ code: 'DEMO-4821', expiresAt: days(-1) });
  if (/\/patients\/[^/]+\/book$/.test(u)) return ok(book);
  if (/\/children\/[^/]+$/.test(u) && req.method === 'GET') return ok(child);
  if (req.method !== 'GET') return ok({ queueNo: 'A008' });
  return throwError(() => new HttpErrorResponse({ status: 404, url: u }));
};
