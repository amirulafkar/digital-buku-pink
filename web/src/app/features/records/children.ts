import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Api } from '../../core/api';
import { I18n } from '../../core/i18n';
import { Connectivity } from '../../core/poll';
import {
  Birth, CODES, ChildRecord, ChildSummary, MILESTONES, Measurement, Screening, ageMonths, bmi, clean, copy, dueDate, rt, todayMy, vaccinesFor,
} from '../../core/records';
import { apiCode } from './book';
import { FORM_STYLES } from './form.css';
import { GrowthChart } from '../../shared/growth-chart';

/** Child record 0 to 6 years (the pink and blue books share one layout; sex picks the edition). */
@Component({
  selector: 'app-children',
  imports: [FormsModule, GrowthChart, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './children.html',
  styles: [FORM_STYLES + ` :host { display: grid; gap: 1rem; } .pick .on { border-color: var(--accent-ink-strong); font-weight: 700; }`],
})
export class ChildrenPanel {
  i = inject(I18n);
  private api = inject(Api);
  private conn = inject(Connectivity);
  patientId = input.required<string>();
  pregnancyId = input<string | null>(null);
  children = input.required<ChildSummary[]>();
  changed = output<void>();

  readonly C = CODES;
  readonly M = MILESTONES;
  readonly today = todayMy();
  selected = signal<string | null>(null);
  child = signal<ChildRecord | null>(null);
  loadFailed = signal(false);
  busy = signal(false);
  msg = signal<{ text: string; bad: boolean } | null>(null);

  adding = signal(false);
  newChild = { displayName: '', sex: 'P', dateOfBirth: '', region: 'peninsular' };
  head = { displayName: '', sex: 'P', dateOfBirth: '', region: 'peninsular' };
  birth: Birth = {};
  screening: Screening & { hearing: NonNullable<Screening['hearing']> } = { hearing: [] };
  meas: Partial<Measurement> = {};
  dose: Record<string, { givenOn: string; batchNo: string }> = {};

  constructor() {
    effect(() => {
      const list = this.children();
      untracked(() => {
        const keep = list.find(c => c.id === this.selected());
        const id = keep?.id ?? list[0]?.id ?? null;
        this.selected.set(id);
        if (id) void this.open(id);
        else this.child.set(null);
      });
    });
  }

  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);
  ro = () => !this.conn.canWrite();
  age = (c: { dateOfBirth: string }) => ageMonths(c.dateOfBirth, this.today);
  bmiOf = (m: Measurement) => bmi(m.weightKg, m.lengthCm);
  schedule = (c: ChildRecord) => vaccinesFor(c.region);
  given = (c: ChildRecord, code: string) => c.immunisations.find(x => x.vaccineCode === code) ?? null;
  due = (c: ChildRecord, months: number | null) => (months === null ? null : dueDate(c.dateOfBirth, months));
  reached = (c: ChildRecord, code: string) => c.milestones.find(x => x.itemCode === code) ?? null;
  doseDraft = (code: string) => (this.dose[code] ??= { givenOn: this.today, batchNo: '' });

  async open(id: string): Promise<void> {
    this.selected.set(id);
    this.loadFailed.set(false);
    this.msg.set(null);
    try {
      const c = await this.api.child(id);
      this.child.set(c);
      this.head = { displayName: c.displayName, sex: c.sex, dateOfBirth: c.dateOfBirth, region: c.region };
      this.birth = copy(c.record.birth) ?? {};
      this.birth.complications ??= [];
      const s = copy(c.record.screening) ?? {};
      this.screening = { ...s, hearing: s.hearing ?? [] };
      this.meas = { measuredOn: this.today, standing: false };
      this.dose = {};
    } catch { this.loadFailed.set(true); }
  }

  toggle(list: string[], code: string, on: boolean): void {
    const at = list.indexOf(code);
    if (on && at < 0) list.push(code);
    if (!on && at >= 0) list.splice(at, 1);
  }

  private async run(fn: () => Promise<unknown>, reloadBook = false): Promise<void> {
    this.busy.set(true);
    this.msg.set(null);
    try {
      await fn();
      const id = this.selected();
      if (reloadBook) this.changed.emit();
      else if (id) await this.open(id);
      this.msg.set({ text: this.r('saved'), bad: false });
    } catch (e) {
      if (apiCode(e) === 'stale') { this.msg.set({ text: this.r('stale'), bad: true }); const id = this.selected(); if (id) await this.open(id); }
      else this.msg.set({ text: this.r('save.failed'), bad: true });
    } finally { this.busy.set(false); }
  }

  create(): Promise<void> {
    return this.run(async () => {
      const c = await this.api.createChild(this.patientId(), clean({ ...this.newChild, pregnancyId: this.pregnancyId(), record: {} }));
      this.selected.set(c.id);
      this.adding.set(false);
      this.newChild = { displayName: '', sex: 'P', dateOfBirth: '', region: 'peninsular' };
    }, true);
  }

  saveRecord(): Promise<void> {
    const c = this.child();
    if (!c) return Promise.resolve();
    return this.run(() => this.api.updateChild(c.id, clean({
      ...this.head, version: c.version, pregnancyId: c.pregnancyId, record: { birth: this.birth, screening: this.screening },
    })), true);
  }

  addMeasurement(): Promise<void> {
    const c = this.child();
    if (!c) return Promise.resolve();
    return this.run(() => this.api.addMeasurement(c.id, clean(this.meas)));
  }

  recordDose(code: string): Promise<void> {
    const c = this.child();
    if (!c) return Promise.resolve();
    const d = this.doseDraft(code);
    return this.run(() => this.api.addImmunisation(c.id, clean({ vaccineCode: code, givenOn: d.givenOn, batchNo: d.batchNo })));
  }
}
