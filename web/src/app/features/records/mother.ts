import { Component, effect, inject, input, output, signal } from '@angular/core';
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
  CODES, MotherRecord, Pregnancy, bmi, clean, copy, gestationWeeks, gwgRange, ogttOutside, rt, suggestEdd, todayMy,
} from '../../core/records';
import { apiCode } from './book';
import { FORM_STYLES } from './form.css';

type Header = Pick<Pregnancy, 'registrationNo' | 'lnmp' | 'lnmpUncertain' | 'edd' | 'redd' | 'gravida' | 'paraBirths' | 'paraLosses'
  | 'heightCm' | 'prePregnancyWeightKg' | 'bookingWeightKg'>;

/** Mother book sections 1 to 15 for one pregnancy. Staff type what the paper book holds; the app only suggests EDD and shows the guide's ranges. */
@Component({
  selector: 'app-mother-form',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './mother.html',
  styles: [FORM_STYLES],
})
export class MotherForm {
  i = inject(I18n);
  private api = inject(Api);
  private conn = inject(Connectivity);
  pregnancy = input.required<Pregnancy>();
  changed = output<void>();

  readonly C = CODES;
  h: Header = {} as Header;
  d: Required<Pick<MotherRecord, 'previousPregnancies' | 'tetanus' | 'ogtt' | 'ultrasound'>> & MotherRecord = this.empty();
  busy = signal(false);
  msg = signal<{ text: string; bad: boolean } | null>(null);
  confirmClose = signal(false);

  constructor() {
    effect(() => { this.reset(this.pregnancy()); });
  }

  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);
  ro = () => this.pregnancy().status === 'closed' || !this.conn.canWrite();
  today = () => todayMy();
  weeks = () => (this.h.lnmp ? gestationWeeks(this.h.lnmp, this.today()) : null);
  eddSuggestion = () => (this.h.lnmp ? suggestEdd(this.h.lnmp) : null);
  preBmi = () => bmi(this.h.prePregnancyWeightKg, this.h.heightCm);
  gwg = () => gwgRange(this.preBmi());
  gained = () => {
    const visits = this.pregnancy().visits.filter(v => v.weightKg);
    const last = visits.at(-1)?.weightKg;
    return last && this.h.prePregnancyWeightKg ? Math.round((last - this.h.prePregnancyWeightKg) * 10) / 10 : null;
  };
  ogttFlag = ogttOutside;

  private empty() {
    return { previousPregnancies: [], tetanus: [], ogtt: [], ultrasound: [], history: { familyPlanning: {}, conditions: [], familyConditions: [] },
      bloodTests: { entries: [] } } as unknown as MotherForm['d'];
  }

  reset(p: Pregnancy): void {
    this.h = {
      registrationNo: p.registrationNo, lnmp: p.lnmp, lnmpUncertain: p.lnmpUncertain, edd: p.edd, redd: p.redd, gravida: p.gravida,
      paraBirths: p.paraBirths, paraLosses: p.paraLosses, heightCm: p.heightCm, prePregnancyWeightKg: p.prePregnancyWeightKg,
      bookingWeightKg: p.bookingWeightKg,
    };
    const rec = copy(p.record) ?? {};
    const e = this.empty();
    this.d = {
      ...e, ...rec,
      previousPregnancies: rec.previousPregnancies ?? [], tetanus: rec.tetanus ?? [], ogtt: rec.ogtt ?? [], ultrasound: rec.ultrasound ?? [],
      history: { ...e.history, ...rec.history, familyPlanning: { ...rec.history?.familyPlanning },
        conditions: rec.history?.conditions ?? [], familyConditions: rec.history?.familyConditions ?? [] },
      bloodTests: { ...rec.bloodTests, entries: rec.bloodTests?.entries ?? [] },
    };
    this.confirmClose.set(false);
  }

  toggle(list: string[], code: string, on: boolean): void {
    const at = list.indexOf(code);
    if (on && at < 0) list.push(code);
    if (!on && at >= 0) list.splice(at, 1);
  }

  add<T>(list: T[], item: T): void { if (list.length < 20) list.push(item); }
  remove<T>(list: T[], at: number): void { list.splice(at, 1); }

  async save(close = false): Promise<void> {
    this.busy.set(true);
    this.msg.set(null);
    const p = this.pregnancy();
    try {
      await this.api.updatePregnancy(p.id, clean({ ...this.h, version: p.version, record: this.d, close }));
      this.msg.set({ text: this.r('saved'), bad: false });
      this.changed.emit();
    } catch (e) {
      if (apiCode(e) === 'stale') { this.msg.set({ text: this.r('stale'), bad: true }); this.changed.emit(); }
      else this.msg.set({ text: this.r('save.failed'), bad: true });
    } finally { this.busy.set(false); }
  }
}
