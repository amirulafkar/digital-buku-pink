import { Lms, WHO_LENGTH_24, WHO_LMS } from './who-lms';
import { Measurement } from './records';

/** Growth chart maths on the WHO Child Growth Standards (0 to 60 months). Reference drawing only: nothing here sets a status. */
export type GrowthKind = 'weight' | 'length' | 'head';
export type Sex = 'L' | 'P';
export const Z_LINES = [-3, -2, 0, 2, 3] as const;
export const MAX_MONTHS = 60;
const DAYS_PER_MONTH = 30.4375;
const DAY = 86_400_000;

/** Value on the WHO curve for a z-score (LMS method). */
export function lmsValue([l, m, s]: Lms, z: number): number {
  return l === 0 ? m * Math.exp(s * z) : m * Math.pow(1 + l * s * z, 1 / l);
}

/** Age in fractional months (days / 30.4375, as WHO). */
export function monthsBetween(dob: string, on: string): number {
  return (Date.parse(on + 'T00:00:00Z') - Date.parse(dob + 'T00:00:00Z')) / DAY / DAYS_PER_MONTH;
}

const lerp = (a: Lms, b: Lms, f: number): Lms => [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])];

/** L, M, S at an age. Length is recumbent below 24 months and standing height from 24 months, like the WHO tables. */
export function lmsAt(kind: GrowthKind, sex: Sex, months: number): Lms {
  const rows = WHO_LMS[kind][sex];
  const x = Math.min(Math.max(months, 0), MAX_MONTHS);
  const a = Math.floor(x);
  const f = x - a;
  if (f === 0 || a >= MAX_MONTHS) return rows[a];
  const next = kind === 'length' && a === 23 ? WHO_LENGTH_24[sex] : rows[a + 1];
  return lerp(rows[a], next, f);
}

/** One reference line as segments of [month, value]. Length has a step at 24 months (lying to standing). */
export function curve(kind: GrowthKind, sex: Sex, z: number, toMonth: number): [number, number][][] {
  const rows = WHO_LMS[kind][sex];
  const end = Math.min(toMonth, MAX_MONTHS);
  if (kind !== 'length' || end <= 24) {
    const seg: [number, number][] = [];
    for (let m = 0; m <= end; m++) seg.push([m, lmsValue(kind === 'length' && m === 24 ? WHO_LENGTH_24[sex] : rows[m], z)]);
    return [seg];
  }
  const lying: [number, number][] = [];
  for (let m = 0; m < 24; m++) lying.push([m, lmsValue(rows[m], z)]);
  lying.push([24, lmsValue(WHO_LENGTH_24[sex], z)]);
  const standing: [number, number][] = [];
  for (let m = 24; m <= end; m++) standing.push([m, lmsValue(rows[m], z)]);
  return [lying, standing];
}

export interface GrowthPoint { months: number; value: number; date: string; shown: number; adjusted: boolean }

/** Measured points to plot. WHO: a standing height before 24 months is plotted +0.7 cm, a lying length from 24 months −0.7 cm. */
export function growthPoints(kind: GrowthKind, dob: string, list: readonly Measurement[]): GrowthPoint[] {
  const out: GrowthPoint[] = [];
  for (const m of list) {
    const raw = kind === 'weight' ? m.weightKg : kind === 'length' ? m.lengthCm : m.headCm;
    if (raw === null || raw === undefined || !(raw > 0)) continue;
    const months = monthsBetween(dob, m.measuredOn);
    if (months < 0 || months > MAX_MONTHS) continue;
    let value = raw;
    let adjusted = false;
    if (kind === 'length') {
      if (m.standing && months < 24) { value = raw + 0.7; adjusted = true; }
      else if (!m.standing && months >= 24) { value = raw - 0.7; adjusted = true; }
    }
    out.push({ months, value: Math.round(value * 100) / 100, date: m.measuredOn, shown: raw, adjusted });
  }
  return out.sort((a, b) => a.months - b.months);
}

/** Months shown on the x axis: the first two years until the child or a point passes 24 months, then 0 to 60. */
export function chartSpan(ageNow: number, points: readonly GrowthPoint[]): 24 | 60 {
  return ageNow > 24 || points.some(p => p.months > 24) ? 60 : 24;
}

/** Y axis range covering the −3 and +3 lines over the span and every point, with a little room. */
export function yRange(kind: GrowthKind, sex: Sex, span: number, points: readonly GrowthPoint[]): [number, number] {
  const lines = [...curve(kind, sex, -3, span), ...curve(kind, sex, 3, span)].flat().map(p => p[1]);
  const all = [...lines, ...points.map(p => p.value)];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const step = kind === 'weight' ? 1 : 5;
  return [Math.max(0, Math.floor((lo - step / 2) / step) * step), Math.ceil((hi + step / 2) / step) * step];
}
