import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Api } from '../../core/api';
import { I18n } from '../../core/i18n';
import { Connectivity } from '../../core/poll';
import { CODES, Pregnancy, Visit, clean, copy, gestationWeeks, rt, todayMy, urinePositive } from '../../core/records';
import { FORM_STYLES } from './form.css';

/** Antenatal visit record (book section 18). Only urine + or more is marked, as the guide states; BP and Hb have no stated threshold, so none is shown. */
@Component({
  selector: 'app-visits',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <div class="panel">
      <div class="scroll vtable">
        <table data-testid="visits-table">
          <thead><tr>
            <th>{{ r('visit.date') }}</th><th>{{ r('visit.place') }}</th><th>{{ r('visit.weeks') }}</th><th>{{ r('visit.weight') }}</th>
            <th>{{ r('visit.bp') }}</th><th>{{ r('visit.urineProtein') }}</th><th>{{ r('visit.urineSugar') }}</th><th>{{ r('visit.hb') }}</th>
            <th>{{ r('visit.fundal') }}</th><th>{{ r('visit.presentation') }}</th><th>{{ r('visit.fhr') }}</th><th>{{ r('visit.next') }}</th><th></th>
          </tr></thead>
          <tbody>
            @for (v of pregnancy().visits; track v.id) {
              <tr>
                <td>{{ v.visitDate }}</td><td>{{ r('place.' + v.place) }}</td><td>{{ v.gestationWeeks ?? '' }}</td><td>{{ v.weightKg ?? '' }}</td>
                <td>@if (v.bpSystolic) { {{ v.bpSystolic }}/{{ v.bpDiastolic }} }</td>
                <td [class.flag]="pos(v.urineProtein)">{{ v.urineProtein ? r('urine.' + v.urineProtein) : '' }}</td>
                <td [class.flag]="pos(v.urineSugar)">{{ v.urineSugar ? r('urine.' + v.urineSugar) : '' }}</td>
                <td>{{ v.hbGdl ?? '' }}</td><td>{{ v.fundalHeightCm ?? '' }}</td>
                <td>{{ v.presentation ? r('presentation.' + v.presentation) : '' }}</td><td>{{ v.fetalHeartRate ?? '' }}</td><td>{{ v.nextAppointment ?? '' }}</td>
                <td>@if (!ro()) { <button mat-button type="button" (click)="edit(v)">{{ r('visit.edit') }}</button> }</td>
              </tr>
            } @empty { <tr><td colspan="13" class="muted">{{ r('none') }}</td></tr> }
          </tbody>
        </table>
      </div>
      <ul class="vcards" data-testid="visits-cards">
        @for (v of pregnancy().visits; track v.id) {
          <li class="vcard">
            <div class="vhead"><b>{{ v.visitDate }}</b><span class="muted">{{ r('place.' + v.place) }}@if (v.gestationWeeks != null) { · {{ r('visit.weeks') }} {{ v.gestationWeeks }} }</span></div>
            <dl>
              @if (v.weightKg != null) { <div><dt>{{ r('visit.weight') }}</dt><dd>{{ v.weightKg }}</dd></div> }
              @if (v.bpSystolic) { <div><dt>{{ r('visit.bp') }}</dt><dd>{{ v.bpSystolic }}/{{ v.bpDiastolic }}</dd></div> }
              @if (v.urineProtein) { <div [class.flag]="pos(v.urineProtein)"><dt>{{ r('visit.urineProtein') }}</dt><dd>{{ r('urine.' + v.urineProtein) }}</dd></div> }
              @if (v.urineSugar) { <div [class.flag]="pos(v.urineSugar)"><dt>{{ r('visit.urineSugar') }}</dt><dd>{{ r('urine.' + v.urineSugar) }}</dd></div> }
              @if (v.hbGdl != null) { <div><dt>{{ r('visit.hb') }}</dt><dd>{{ v.hbGdl }}</dd></div> }
              @if (v.fundalHeightCm != null) { <div><dt>{{ r('visit.fundal') }}</dt><dd>{{ v.fundalHeightCm }}</dd></div> }
              @if (v.presentation) { <div><dt>{{ r('visit.presentation') }}</dt><dd>{{ r('presentation.' + v.presentation) }}</dd></div> }
              @if (v.fetalHeartRate != null) { <div><dt>{{ r('visit.fhr') }}</dt><dd>{{ v.fetalHeartRate }}</dd></div> }
              @if (v.nextAppointment) { <div><dt>{{ r('visit.next') }}</dt><dd>{{ v.nextAppointment }}</dd></div> }
            </dl>
            @if (!ro()) { <button mat-stroked-button type="button" (click)="edit(v)">{{ r('visit.edit') }}</button> }
          </li>
        } @empty { <li class="muted">{{ r('none') }}</li> }
      </ul>
      @if (!ro() && !draft()) {
        <div><button mat-flat-button type="button" (click)="startNew()" data-testid="add-visit"><i class="ph ph-plus" aria-hidden="true"></i>{{ r('visit.add') }}</button></div>
      }
      <p class="msg" [class.bad]="msg()?.bad" role="status" aria-live="polite">{{ msg()?.text }}</p>
    </div>

    @if (draft(); as v) {
      <form class="panel" (ngSubmit)="save()">
        <h2>{{ v.id ? r('visit.edit') : r('visit.add') }}</h2>
        <div class="row">
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.date') }}</mat-label>
            <input matInput type="date" name="vd" required [max]="today" [(ngModel)]="v.visitDate" (ngModelChange)="autoWeeks()" data-testid="visit-date" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.place') }}</mat-label>
            <mat-select name="vp" [(ngModel)]="v.place">@for (c of C.place; track c) { <mat-option [value]="c">{{ r('place.' + c) }}</mat-option> }</mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.weeks') }}</mat-label><input matInput type="number" name="vw" min="0" max="45" [(ngModel)]="v.gestationWeeks" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.weight') }}</mat-label><input matInput type="number" name="vkg" step="0.1" [(ngModel)]="v.weightKg" data-testid="visit-weight" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.bpSys') }}</mat-label><input matInput type="number" name="bps" [(ngModel)]="v.bpSystolic" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.bpDia') }}</mat-label><input matInput type="number" name="bpd" [(ngModel)]="v.bpDiastolic" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.pulse') }}</mat-label><input matInput type="number" name="pu" [(ngModel)]="v.pulse" /></mat-form-field>
          <mat-checkbox name="oe" [(ngModel)]="v.oedema">{{ r('visit.oedema') }}</mat-checkbox>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.urineProtein') }}</mat-label>
            <mat-select name="up" [(ngModel)]="v.urineProtein"><mat-option [value]="null">{{ r('unknown') }}</mat-option>
              @for (c of C.urine; track c) { <mat-option [value]="c">{{ r('urine.' + c) }}</mat-option> }</mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.urineSugar') }}</mat-label>
            <mat-select name="us" [(ngModel)]="v.urineSugar"><mat-option [value]="null">{{ r('unknown') }}</mat-option>
              @for (c of C.urine; track c) { <mat-option [value]="c">{{ r('urine.' + c) }}</mat-option> }</mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.hb') }}</mat-label><input matInput type="number" name="hb" step="0.1" [(ngModel)]="v.hbGdl" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.fundal') }}</mat-label><input matInput type="number" name="fh" [(ngModel)]="v.fundalHeightCm" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.presentation') }}</mat-label>
            <mat-select name="pr" [(ngModel)]="v.presentation"><mat-option [value]="null">{{ r('unknown') }}</mat-option>
              @for (c of C.presentation; track c) { <mat-option [value]="c">{{ r('presentation.' + c) }}</mat-option> }</mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.fhr') }}</mat-label><input matInput type="number" name="fhr" [(ngModel)]="v.fetalHeartRate" /></mat-form-field>
          <mat-checkbox name="fm" [(ngModel)]="v.fetalMovement">{{ r('visit.movement') }}</mat-checkbox>
          <mat-form-field appearance="outline" class="wide"><mat-label>{{ r('visit.notes') }}</mat-label><textarea matInput name="no" maxlength="500" rows="2" [(ngModel)]="v.notes"></textarea></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('visit.next') }}</mat-label><input matInput type="date" name="na" [(ngModel)]="v.nextAppointment" /></mat-form-field>
        </div>
        <div class="acts">
          <button mat-flat-button type="submit" [disabled]="busy() || !v.visitDate" data-testid="save-visit"><i class="ph ph-floppy-disk" aria-hidden="true"></i>{{ r('save') }}</button>
          <button mat-button type="button" (click)="draft.set(null)">{{ r('cancel') }}</button>
        </div>
      </form>
    }`,
  styles: [FORM_STYLES + `
    .vcards { display: none; list-style: none; margin: 0; padding: 0; gap: .75rem; }
    .vcard { display: grid; gap: .5rem; padding: .85rem 1rem; border: 1px solid var(--line); border-radius: 12px; }
    .vhead { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .25rem .75rem; }
    .vcard dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); gap: .5rem .75rem; margin: 0; }
    .vcard dt { font-size: .8rem; color: var(--muted); }
    .vcard dd { margin: 0; font-weight: 600; }
    .vcard .flag { border-radius: 8px; padding: .15rem .4rem; }
    .vcard button { justify-self: start; min-height: 44px; }
    @media (max-width: 720px) { .vtable { display: none; } .vcards { display: grid; } }
  `],
})
export class VisitsPanel {
  i = inject(I18n);
  private api = inject(Api);
  private conn = inject(Connectivity);
  pregnancy = input.required<Pregnancy>();
  changed = output<void>();

  readonly C = CODES;
  readonly today = todayMy();
  draft = signal<Visit | null>(null);
  busy = signal(false);
  msg = signal<{ text: string; bad: boolean } | null>(null);

  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);
  ro = () => this.pregnancy().status === 'closed' || !this.conn.canWrite();
  pos = urinePositive;

  startNew(): void {
    this.msg.set(null);
    this.draft.set({ visitDate: this.today, place: 'K' });
    this.autoWeeks();
  }

  edit(v: Visit): void { this.msg.set(null); this.draft.set(copy(v)); }

  /** Fills POA from LNMP for a new visit; the nurse can change it. */
  autoWeeks(): void {
    const v = this.draft();
    const lnmp = this.pregnancy().lnmp;
    if (v && !v.id && lnmp && v.visitDate) v.gestationWeeks = Math.max(0, gestationWeeks(lnmp, v.visitDate));
  }

  async save(): Promise<void> {
    const v = this.draft();
    if (!v) return;
    this.busy.set(true);
    this.msg.set(null);
    const { id, updatedAt, ...body } = v;
    void updatedAt;
    try {
      if (id) await this.api.updateVisit(id, clean(body));
      else await this.api.addVisit(this.pregnancy().id, clean(body));
      this.draft.set(null);
      this.msg.set({ text: this.r('saved'), bad: false });
      this.changed.emit();
    } catch { this.msg.set({ text: this.r('save.failed'), bad: true }); }
    finally { this.busy.set(false); }
  }
}
