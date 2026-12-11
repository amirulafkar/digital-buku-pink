import {
  CODES, FACTORS, MILESTONES, REC, VACCINES, addDays, ageMonths, bmi, dueDate, factorLabel, gestationWeeks, gwgRange,
  ogttOutside, rt, suggestEdd, todayMy, urinePositive, vaccinesFor,
} from './records';

describe('R1 records helpers', () => {
  it('has every label in both languages, with no em dashes and no waiting-time wording', () => {
    for (const [k, [en, ms]] of Object.entries(REC)) {
      expect(en.trim().length, k).toBeGreaterThan(0);
      expect(ms.trim().length, k).toBeGreaterThan(0);
      for (const v of [en, ms]) {
        expect(v, k).not.toContain('—');
        expect(v, k).not.toMatch(/estimat|wait(ing)?\s*time|anggaran|masa\s+menunggu/i);
      }
    }
  });

  it('labels every code it lists', () => {
    const groups: [string, readonly string[]][] = [
      ['colour', CODES.colours], ['phase', CODES.phases], ['urine', CODES.urine], ['presentation', CODES.presentation],
      ['place', CODES.place], ['condition', CODES.conditions], ['tetanus', CODES.tetanus], ['outcome', CODES.outcome],
      ['deliveryType', CODES.deliveryType], ['sex', CODES.sex], ['bloodGroup', CODES.bloodGroup], ['rhesus', CODES.rhesus],
      ['bloodTest', CODES.bloodTest], ['testResult', CODES.testResult], ['region', CODES.region], ['birthPlace', CODES.birthPlace],
      ['birthType', CODES.birthType], ['birthComplication', CODES.birthComplication], ['plurality', CODES.plurality], ['g6pd', CODES.g6pd],
      ['hearingTest', CODES.hearingTest], ['hearingResult', CODES.hearingResult], ['weightStatus', CODES.weightStatus],
      ['lengthStatus', CODES.lengthStatus], ['bmiStatus', CODES.bmiStatus],
    ];
    for (const [g, codes] of groups) for (const c of codes) expect(REC[`${g}.${c}`], `${g}.${c}`).toBeDefined();
    for (const c of CODES.familyConditions) expect(REC[`condition.${c}`], c).toBeDefined();
    for (const v of VACCINES) expect(REC[`vaccine.${v.code}`], v.code).toBeDefined();
    for (const m of MILESTONES) expect(REC[`milestone.${m.code}`], m.code).toBeDefined();
  });

  it('fills placeholders and falls back to the key', () => {
    expect(rt('en', 'child.age', { months: 3 })).toBe('3 months old');
    expect(rt('ms', 'child.age', { months: 3 })).toBe('Umur 3 bulan');
    expect(rt('en', 'no.such.key')).toBe('no.such.key');
  });

  it('names factors by list and item number, never by invented wording', () => {
    expect(factorLabel('en', 'an_yellow_03')).toBe('Yellow list item 3');
    expect(factorLabel('ms', 'pn_red_12')).toBe('Senarai Merah item 12');
    expect(FACTORS['antenatal:red'].length).toBe(16);
    expect(FACTORS['postnatal:yellow'].at(-1)).toBe('pn_yellow_11');
  });

  it('works out dates without time zone drift', () => {
    expect(suggestEdd('2026-03-01')).toBe('2026-12-06');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(gestationWeeks('2026-07-24', '2026-12-11')).toBe(20);
    expect(todayMy(new Date('2026-12-10T17:00:00Z'))).toBe('2026-12-11');
    expect(ageMonths('2026-09-27', '2026-12-11')).toBe(2);
    expect(ageMonths('2026-09-27', '2026-12-27')).toBe(3);
    expect(dueDate('2026-01-31', 1)).toBe('2026-02-28');
    expect(dueDate('2026-09-27', 2)).toBe('2026-11-27');
  });

  it('uses only the thresholds the MOH guide states', () => {
    expect(bmi(60, 160)).toBe(23.4);
    expect(bmi(null, 160)).toBeNull();
    expect(gwgRange(17)).toEqual([12.5, 18]);
    expect(gwgRange(23.4)).toEqual([11.5, 16]);
    expect(gwgRange(27)).toEqual([7, 11.5]);
    expect(gwgRange(31)).toEqual([5, 9]);
    expect(ogttOutside({ fastingMmol: 5.0, twoHourMmol: 7.7 })).toBe(false);
    expect(ogttOutside({ fastingMmol: 5.1 })).toBe(true);
    expect(ogttOutside({ twoHourMmol: 7.8 })).toBe(true);
    expect(urinePositive('trace')).toBe(false);
    expect(urinePositive('p2')).toBe(true);
  });

  it('shows regional vaccines only for that region', () => {
    expect(vaccinesFor('peninsular').some(v => v.code === 'je1')).toBe(false);
    expect(vaccinesFor('sarawak').some(v => v.code === 'je1')).toBe(true);
    expect(vaccinesFor('sabah').some(v => v.code === 'measles_sabah')).toBe(true);
  });
});
