// Test sign-in: phone "test", password "test" opens the mother app as Siti (demo) with made-up data.
// Everything happens in this browser tab. No call reaches the API and no real record is read or changed.
// Like the real sign-in it lives in memory only, so a reload ends it.
// It exists so the screens can be seen while the hosted database is not connected. Remove it before any real use.
import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';

export const TEST_USER = 'test';
export const TEST_PASSWORD = 'test';

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
const jwt = () => `${b64({ alg: 'none' })}.${b64({ exp: Math.floor(Date.now() / 1000) + 86400 })}.demo`;
const today = () => new Date().toISOString().slice(0, 10);
const days = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

const v = (d: string, w: number, kg: number, sys: number, dia: number, fh: number) =>
  ({ id: 'v' + d, visitDate: d, place: 'K', gestationWeeks: w, weightKg: kg, bpSystolic: sys, bpDiastolic: dia, pulse: 82, oedema: false, urineProtein: 'nil', urineSugar: 'nil', hbGdl: 11.8, fundalHeightCm: fh || null, presentation: w > 28 ? 'cephalic' : null, fetalHeartRate: w > 12 ? 142 : null, fetalMovement: w > 20 ? true : null, notes: null, nextAppointment: null });
const book = () => ({
  patientId: 'p1', displayName: 'Siti (demo)', children: [{ id: 'k1', displayName: 'Adam (demo)', sex: 'L', dateOfBirth: '2025-03-02' }],
  pregnancies: [{
    id: 'g1', patientId: 'p1', status: 'open', registrationNo: 'DEMO-0001', lnmp: '2026-05-20', lnmpUncertain: false, edd: '2027-02-24', redd: null,
    gravida: 2, paraBirths: 1, paraLosses: 0, heightCm: 156, prePregnancyWeightKg: 54, bookingWeightKg: 55.2, colour: 'green', colourPhase: 'antenatal',
    record: { bloodTests: { bloodGroup: 'O', rhesus: 'positive' } }, version: 3, createdAt: days(150), updatedAt: days(3),
    visits: [v('2026-07-15', 8, 55.2, 110, 70, 0), v('2026-09-10', 16, 57.0, 112, 72, 16), v('2026-11-05', 24, 60.1, 116, 74, 24), v('2026-12-15', 30, 62.4, 118, 76, 29)],
    colours: [{ id: 'cc1', phase: 'antenatal', colour: 'green', factors: [], note: null, createdAt: days(150) }],
  }],
});
const measurements = ([['2025-03-02', 3.1, 49, 34], ['2025-06-02', 6.2, 61, 40], ['2025-09-02', 7.9, 67.5, 43], ['2026-03-02', 9.6, 75, 45.5], ['2026-09-02', 11.0, 82, 47]] as const)
  .map(([d, w, l, h], i) => ({ id: 'm' + i, measuredOn: d, weightKg: w, lengthCm: l, standing: false, headCm: h, weightStatus: null, lengthStatus: null, bmiStatus: null }));

let on = false;
let milestones: { itemCode: string; achievedOn: string }[] = [];
let checkedIn: string | null = null;

/** True while this tab is signed in with the test sign-in. */
export const isTestSession = () => on;

const ok = (body: unknown) => of(new HttpResponse({ status: 200, body })).pipe(delay(120));
const token = () => ({ accessToken: jwt(), refreshToken: 'test', expiresIn: 86400, role: 'patient' });

export const testLoginInterceptor: HttpInterceptorFn = (req, next) => {
  const u = req.url;
  if (!u.includes('/api/')) return next(req);
  if (u.endsWith('/auth/login')) {
    const b = req.body as { identifier?: string; password?: string } | null;
    if (b?.identifier?.trim() !== TEST_USER || b?.password !== TEST_PASSWORD) return next(req);
    on = true; milestones = [{ itemCode: 'smile', achievedOn: '2025-04-20' }]; checkedIn = null;
    return ok(token());
  }
  if (!on) return next(req);
  if (u.endsWith('/auth/refresh')) return ok(token());
  if (u.endsWith('/auth/logout')) { on = false; return ok({}); }
  if (u.endsWith('/api/v1/me')) return ok({ displayName: 'Siti (demo)', clinicName: 'Klinik Kesihatan Demo', language: 'ms' });
  if (u.endsWith('/appointments/next')) return ok({ scheduledAt: `${today()}T01:00:00Z`, type: 'antenatal', clinicName: 'Klinik Kesihatan Demo' });
  if (u.endsWith('/queue/me')) return ok(checkedIn ? { queueNo: 'A008', status: 'waiting', updatedAt: checkedIn, roomName: null } : { queueNo: null });
  if (u.endsWith('/checkins')) { checkedIn = new Date().toISOString(); return ok({ queueEntryId: 'q8', queueNo: 'A008', status: 'waiting', checkedInAt: checkedIn }); }
  if (u.endsWith('/book')) return ok(book());
  if (/\/children\/[^/]+\/milestones$/.test(u)) {
    const m = req.body as { itemCode: string; achievedOn: string };
    milestones = [...milestones.filter(x => x.itemCode !== m.itemCode), m];
    return ok(m);
  }
  if (/\/children\/[^/]+$/.test(u)) return ok({
    id: 'k1', motherPatientId: 'p1', pregnancyId: null, displayName: 'Adam (demo)', sex: 'L', dateOfBirth: '2025-03-02', region: 'peninsular',
    record: { birth: { birthWeightKg: 3.1, lengthCm: 49, headCm: 34 } }, version: 1, milestones: [...milestones], measurements,
    immunisations: [{ id: 'i1', vaccineCode: 'bcg', givenOn: '2025-03-02', batchNo: null }, { id: 'i2', vaccineCode: 'hepb1', givenOn: '2025-03-02', batchNo: null }],
  });
  return throwError(() => new HttpErrorResponse({ status: 404, url: u }));
};
