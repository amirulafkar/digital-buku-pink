import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Measurement } from '../core/records';
import { GrowthChart } from './growth-chart';

const meas = (measuredOn: string, v: Partial<Measurement>): Measurement => ({
  id: measuredOn, measuredOn, weightKg: null, lengthCm: null, standing: false, headCm: null, weightStatus: null, lengthStatus: null, bmiStatus: null, ...v,
});

function render(list: Measurement[], lang: 'en' | 'ms' = 'en') {
  const f = TestBed.createComponent(GrowthChart);
  f.componentRef.setInput('lang', lang);
  f.componentRef.setInput('sex', 'P');
  f.componentRef.setInput('dob', '2026-01-01');
  f.componentRef.setInput('measurements', list);
  f.detectChanges();
  return f;
}

describe('GrowthChart', () => {
  it('draws five WHO lines, three bands and one dot per measurement', () => {
    const f = render([meas('2026-01-01', { weightKg: 3.2 }), meas('2026-04-01', { weightKg: 6 }), meas('2026-07-01', { weightKg: 7.4 })]);
    const svg: SVGElement = f.nativeElement.querySelector('[data-testid="growth-chart"]');
    expect(svg.querySelectorAll('path.z').length).toBe(5);
    expect(svg.querySelectorAll('path.band').length).toBe(3);
    expect(svg.querySelectorAll('circle.pt').length).toBe(3);
    expect(svg.getAttribute('aria-label')).toContain('3 measurements plotted');
    expect(svg.innerHTML).not.toContain('NaN');
    expect(f.nativeElement.textContent).toContain('Weight-for-age (girls)');
  });

  it('switches to length, splits the lines at 2 years and marks adjusted points hollow', () => {
    const f = render([meas('2026-06-01', { lengthCm: 64, standing: true }), meas('2028-06-01', { lengthCm: 90 })]);
    f.nativeElement.querySelector('[data-testid="chart-length"]').click();
    f.detectChanges();
    const svg: SVGElement = f.nativeElement.querySelector('svg');
    expect(svg.querySelectorAll('path.z').length).toBe(10);
    expect(svg.querySelectorAll('circle.pt.hollow').length).toBe(2);
    expect(f.nativeElement.textContent).toContain('Hollow dot');
  });

  it('says so when there is nothing to plot, in Malay too', () => {
    const f = render([], 'ms');
    expect(f.nativeElement.textContent).toContain('Belum ada ukuran untuk diplot.');
    expect(f.nativeElement.querySelectorAll('circle.pt').length).toBe(0);
  });
});
