import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '../../core/i18n';
import { rt } from '../../core/records';
import { PatientSearch, SearchPick } from '../../shared/patient-search';
import { BookView } from './book';

/** R1 records page: find a mother, then open her book. The chosen patient stays in memory, never in the URL. */
@Component({
  selector: 'app-records',
  imports: [MatButtonModule, PatientSearch, BookView],
  template: `
    <section aria-labelledby="rec-h">
      <h1 id="rec-h">{{ r('title') }}</h1>
      @if (patientId(); as id) {
        <button mat-stroked-button type="button" class="back" (click)="patientId.set(null)" data-testid="records-back">
          <i class="ph ph-arrow-left" aria-hidden="true"></i>{{ r('back') }}</button>
        <app-book [patientId]="id" />
      } @else {
        <p class="lead">{{ r('find') }}</p>
        <div class="panel"><app-patient-search [actions]="['records']" (pick)="open($event)" /></div>
      }
    </section>`,
  styles: [`
    h1 { margin: 0 0 1rem; font-family: var(--font-head); font-size: 2rem; }
    .lead { margin: 0 0 1rem; color: var(--muted); }
    .back { margin-bottom: 1rem; min-height: 44px; }
    .back i { margin-right: .35rem; }
    .panel { padding: 1.5rem; border: 1px solid var(--card-edge); border-radius: var(--r-3); background: var(--surface); box-shadow: var(--neu-raised); }
  `],
})
export class Records {
  i = inject(I18n);
  patientId = signal<string | null>(null);
  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);
  open(p: SearchPick): void { if (p.action === 'records') this.patientId.set(p.hit.id); }
}
