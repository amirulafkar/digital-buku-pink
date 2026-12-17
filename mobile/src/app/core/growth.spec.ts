import { describe, expect, it } from 'vitest';
import { chartSpan, curve, growthPoints, lmsAt, lmsValue, monthsBetween, yRange } from './growth';
import { Measurement } from './records';

const m = (measuredOn: string, v: Partial<Measurement>): Measurement => ({
  id: measuredOn, measuredOn, weightKg: null, lengthCm: null, standing: false, headCm: null, weightStatus: null, lengthStatus: null, bmiStatus: null, ...v,
});

describe('WHO growth curves', () => {
  it('matches the published WHO weight-for-age medians', () => {
    expect(lmsAt('weight', 'L', 0)[1]).toBeCloseTo(3.3464, 3);
    expect(lmsAt('weight', 'L', 12)[1]).toBeCloseTo(9.6479, 3);
    expect(lmsAt('weight', 'P', 12)[1]).toBeCloseTo(8.948, 2);
  });

  it('gives the WHO -3 and +3 SD birth weights for boys', () => {
    const b = lmsAt('weight', 'L', 0);
    expect(lmsValue(b, -3)).toBeCloseTo(2.1, 1);
    expect(lmsValue(b, 3)).toBeCloseTo(5.0, 1);
  });

  it('splits length into lying (to 24 months) and standing height', () => {
    const segs = curve('length', 'L', 0, 60);
    expect(segs.length).toBe(2);
    expect(segs[0].at(-1)![1]).toBeCloseTo(87.816, 2);
    expect(segs[1][0][1]).toBeCloseTo(87.116, 2);
    expect(segs[1].at(-1)![1]).toBeCloseTo(109.96, 1);
  });

  it('uses one segment when the chart stops at 24 months', () => {
    expect(curve('weight', 'P', 2, 24)).toHaveLength(1);
    expect(curve('weight', 'P', 2, 24)[0]).toHaveLength(25);
  });
});

describe('growth points', () => {
  const dob = '2025-01-01';

  it('counts age in WHO months (30.4375 days)', () => {
    expect(monthsBetween(dob, '2026-01-01')).toBeCloseTo(365 / 30.4375, 5);
  });

  it('plots a standing height before 2 years 0.7 cm higher and a lying length after 2 years 0.7 cm lower', () => {
    const pts = growthPoints('length', dob, [
      m('2026-01-01', { lengthCm: 75, standing: true }),
      m('2027-06-01', { lengthCm: 88, standing: false }),
      m('2025-07-01', { lengthCm: 66, standing: false }),
    ]);
    expect(pts.map(p => p.value)).toEqual([66, 75.7, 87.3]);
    expect(pts.map(p => p.adjusted)).toEqual([false, true, true]);
    expect(pts[1].shown).toBe(75);
  });

  it('skips empty values and anything past 5 years or before birth', () => {
    const pts = growthPoints('weight', dob, [m('2024-12-01', { weightKg: 3 }), m('2025-03-01', {}), m('2031-01-01', { weightKg: 20 }), m('2025-02-01', { weightKg: 4.2 })]);
    expect(pts).toHaveLength(1);
    expect(pts[0].value).toBe(4.2);
  });

  it('widens the chart to 5 years once the child or a point passes 2 years', () => {
    expect(chartSpan(10, [])).toBe(24);
    expect(chartSpan(30, [])).toBe(60);
    expect(chartSpan(10, growthPoints('weight', dob, [m('2027-03-01', { weightKg: 13 })]))).toBe(60);
  });

  it('keeps every point and the outer lines inside the y range', () => {
    const pts = growthPoints('weight', dob, [m('2025-06-01', { weightKg: 14 })]);
    const [lo, hi] = yRange('weight', 'P', 24, pts);
    expect(lo).toBeGreaterThanOrEqual(0);
    expect(hi).toBeGreaterThanOrEqual(14);
    expect(lo).toBeLessThanOrEqual(lmsValue(lmsAt('weight', 'P', 0), -3));
  });
});
