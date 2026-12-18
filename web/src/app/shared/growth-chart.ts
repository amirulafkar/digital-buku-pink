import { Component, computed, input, signal } from '@angular/core';
import { GrowthKind, Sex, Z_LINES, chartSpan, curve, growthPoints, lmsAt, lmsValue, monthsBetween, yRange } from '../core/growth';
import { Measurement, RecLang, rt, todayMy } from '../core/records';

const W = 640;
const H = 380;
const PAD = { l: 46, r: 40, t: 16, b: 42 };
const PW = W - PAD.l - PAD.r;
const PH = H - PAD.t - PAD.b;
const KINDS: readonly GrowthKind[] = ['weight', 'length', 'head'];
const LABEL: Record<number, string> = { [-3]: '-3', [-2]: '-2', 0: '0', 2: '+2', 3: '+3' };

/**
 * WHO growth chart drawn from the measurements already in the book. Reference only: it shows where a point sits
 * against the WHO lines and never sets or suggests a status. The data table next to it stays the accessible record.
 */
@Component({
  selector: 'app-growth-chart',
  template: `
    <div class="gc">
      <div class="kinds" role="group" [attr.aria-label]="r('chart.pick')">
        @for (k of kinds; track k) {
          <button type="button" class="kind" [class.on]="kind() === k" [attr.aria-pressed]="kind() === k" (click)="kind.set(k)"
            [attr.data-testid]="'chart-' + k">{{ r('chart.tab.' + k) }}</button>
        }
      </div>
      <h3 class="title">{{ r('chart.' + kind(), { edition: r(sex() === 'L' ? 'chart.boys' : 'chart.girls') }) }}</h3>
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="summary()" data-testid="growth-chart">
        <path class="band out" [attr.d]="band(-3, -2)" />
        <path class="band out" [attr.d]="band(2, 3)" />
        <path class="band in" [attr.d]="band(-2, 2)" />
        @for (t of xTicks(); track t) {
          <line class="grid" [attr.x1]="x(t)" [attr.x2]="x(t)" [attr.y1]="PAD.t" [attr.y2]="PAD.t + PH" />
          <text class="tick" [attr.x]="x(t)" [attr.y]="PAD.t + PH + 16" text-anchor="middle">{{ t }}</text>
        }
        @for (t of yTicks(); track t) {
          <line class="grid" [attr.x1]="PAD.l" [attr.x2]="PAD.l + PW" [attr.y1]="y(t)" [attr.y2]="y(t)" />
          <text class="tick" [attr.x]="PAD.l - 6" [attr.y]="y(t) + 4" text-anchor="end">{{ t }}</text>
        }
        @for (l of lines(); track l.z) {
          @for (d of l.paths; track $index) { <path [attr.class]="'z z' + abs(l.z)" [attr.d]="d" /> }
          <text class="zl" [attr.x]="PAD.l + PW + 4" [attr.y]="l.labelY + 4">{{ label(l.z) }}</text>
        }
        @if (pts().length > 1) { <polyline class="trace" [attr.points]="trace()" /> }
        @for (p of pts(); track p.date + p.months) {
          <circle class="pt" [class.hollow]="p.adjusted" [attr.cx]="x(p.months)" [attr.cy]="y(p.value)" r="4.5">
            <title>{{ p.date }}: {{ p.shown }} {{ unit() }}</title>
          </circle>
        }
        <text class="axis" [attr.x]="PAD.l + PW / 2" [attr.y]="H - 6" text-anchor="middle">{{ r('chart.months') }}</text>
        <text class="axis" [attr.x]="12" [attr.y]="PAD.t + PH / 2" text-anchor="middle" [attr.transform]="'rotate(-90 12 ' + (PAD.t + PH / 2) + ')'">{{ unit() }}</text>
      </svg>
      @if (!pts().length) { <p class="muted">{{ r('chart.none') }}</p> }
      @if (past60()) { <p class="muted">{{ r('chart.past60') }}</p> }
      @if (anyAdjusted()) { <p class="muted small">{{ r('chart.adjusted') }}</p> }
      <p class="muted small">{{ r('chart.note') }}</p>
    </div>
  `,
  styles: [`
    .gc { display: grid; gap: .5rem; }
    .kinds { display: flex; flex-wrap: wrap; gap: .4rem; }
    .kind { font: inherit; padding: .35rem .8rem; border-radius: 999px; border: 1px solid var(--line); background: transparent; color: var(--text); cursor: pointer; min-height: 36px; }
    .kind.on { border-color: var(--accent-ink); background: var(--accent-soft); color: var(--accent-ink); font-weight: 700; }
    .kind:focus-visible { outline: 2px solid var(--accent-ink); outline-offset: 2px; }
    .title { margin: .25rem 0 0; font-size: 1rem; }
    svg { width: 100%; height: auto; max-width: 720px; display: block; }
    .band.in { fill: var(--accent-soft); }
    .band.out { fill: var(--warn-soft); }
    .grid { stroke: var(--line); stroke-width: 1; }
    .tick, .axis, .zl { fill: var(--muted); font-size: 12px; font-family: var(--font-ui); }
    .axis { fill: var(--text); }
    .z { fill: none; stroke-width: 1.6; }
    .z0 { stroke: var(--lav-ink); stroke-width: 2.2; }
    .z2 { stroke: var(--warn-ink); }
    .z3 { stroke: var(--danger); stroke-dasharray: 5 4; }
    .trace { fill: none; stroke: var(--accent-ink); stroke-width: 1.8; }
    .pt { fill: var(--accent-ink); stroke: var(--surface-solid); stroke-width: 1.5; }
    .pt.hollow { fill: var(--surface-solid); stroke: var(--accent-ink); stroke-width: 2; }
    .small { font-size: .85rem; margin: 0; }
  `],
})
export class GrowthChart {
  lang = input.required<RecLang>();
  sex = input.required<Sex>();
  dob = input.required<string>();
  measurements = input.required<readonly Measurement[]>();
  kind = signal<GrowthKind>('weight');

  readonly kinds = KINDS;
  readonly W = W; readonly H = H; readonly PAD = PAD; readonly PW = PW; readonly PH = PH;

  r = (k: string, p?: Record<string, string | number>) => rt(this.lang(), k, p);
  abs = Math.abs;
  label = (z: number) => LABEL[z];
  unit = computed(() => this.r(this.kind() === 'weight' ? 'chart.kg' : 'chart.cm'));

  pts = computed(() => growthPoints(this.kind(), this.dob(), this.measurements()));
  past60 = computed(() => this.measurements().some(m => monthsBetween(this.dob(), m.measuredOn) > 60));
  anyAdjusted = computed(() => this.pts().some(p => p.adjusted));
  span = computed(() => chartSpan(monthsBetween(this.dob(), todayMy()), this.pts()));
  range = computed(() => yRange(this.kind(), this.sex(), this.span(), this.pts()));

  x = (m: number) => PAD.l + (m / this.span()) * PW;
  y = (v: number) => { const [lo, hi] = this.range(); return PAD.t + PH - ((v - lo) / (hi - lo)) * PH; };

  xTicks = computed(() => { const step = this.span() === 24 ? 3 : 6; return Array.from({ length: this.span() / step + 1 }, (_, i) => i * step); });
  yTicks = computed(() => {
    const [lo, hi] = this.range();
    const k = this.kind();
    const step = k === 'weight' ? (hi - lo > 16 ? 2 : 1) : k === 'head' ? 2 : 5;
    const out: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 10) / 10);
    return out;
  });

  private path = (seg: [number, number][]) => seg.map(([m, v], i) => `${i ? 'L' : 'M'}${this.x(m).toFixed(1)},${this.y(v).toFixed(1)}`).join('');

  lines = computed(() => Z_LINES.map(z => {
    const segs = curve(this.kind(), this.sex(), z, this.span());
    return { z, paths: segs.map(s => this.path(s)), labelY: this.y(lmsValue(lmsAt(this.kind(), this.sex(), this.span()), z)) };
  }));

  /** Filled area between two z lines, one closed shape per segment (length splits at 24 months). */
  band(zLo: number, zHi: number): string {
    const lo = curve(this.kind(), this.sex(), zLo, this.span());
    const hi = curve(this.kind(), this.sex(), zHi, this.span());
    return lo.map((seg, i) => this.path(seg) + this.path([...hi[i]].reverse()).replace(/^M/, 'L') + 'Z').join('');
  }

  trace = computed(() => this.pts().map(p => `${this.x(p.months).toFixed(1)},${this.y(p.value).toFixed(1)}`).join(' '));

  summary = computed(() => {
    const p = this.pts();
    const title = this.r('chart.' + this.kind(), { edition: this.r(this.sex() === 'L' ? 'chart.boys' : 'chart.girls') });
    if (!p.length) return `${title}. ${this.r('chart.none')}`;
    const last = p[p.length - 1];
    return `${title}. ${this.r('chart.summary', { count: p.length, value: last.shown, unit: this.unit(), date: last.date })}`;
  });
}
