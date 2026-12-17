import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { I18n } from '../../core/i18n';
import { Connectivity } from '../../core/poll';
import { ChildRecord, MILESTONES, ageMonths, bmi, dueDate, rt, todayMy, vaccinesFor } from '../../core/records';
import { GrowthChart } from '../../shared/growth-chart';
import { PageHeading } from '../../shared/page-heading';
import { ErrorState, Skeleton } from '../../shared/states';
import { RECORD_STYLES } from './book';

/** One child's record. The clinic writes growth and doses; the parent records the date each milestone was reached. */
@Component({
  selector: 'app-child',
  imports: [FormsModule, GrowthChart, PageHeading, RouterLink, Skeleton, ErrorState],
  template: `
    <section class="page" aria-labelledby="h">
      <a routerLink="/book" class="muted"><i class="ph ph-arrow-left" aria-hidden="true"></i> {{ r('title') }}</a>
      @if (failed()) { <app-error [text]="r('loading.failed')" (retry)="load()" /> }
      @else if (!c()) { <app-skeleton /> }
      @else {
        <h1 id="h" pageHeading data-testid="child-name">{{ c()!.displayName }}</h1>
        <p class="muted">{{ r('sex.' + c()!.sex) }} · {{ r('child.age', { months: age() }) }}</p>

        @if (c()!.record.birth; as b) {
          <div class="card grid"><h2>{{ r('child.birth') }}</h2>
            <dl>
              @if (b.birthWeightKg) { <div><dt>{{ r('f.birthWeightKg') }}</dt><dd>{{ b.birthWeightKg }}</dd></div> }
              @if (b.lengthCm) { <div><dt>{{ r('child.length') }}</dt><dd>{{ b.lengthCm }}</dd></div> }
              @if (b.headCm) { <div><dt>{{ r('child.head') }}</dt><dd>{{ b.headCm }}</dd></div> }
              @if (b.gestationWeeks) { <div><dt>{{ r('f.gestationWeeks') }}</dt><dd>{{ b.gestationWeeks }}</dd></div> }
              @if (b.vitaminK != null) { <div><dt>{{ r('child.vitaminK') }}</dt><dd>{{ b.vitaminK ? r('yes') : r('no') }}</dd></div> }
            </dl></div>
        }

        <div class="card grid"><h2>{{ r('child.growth') }}</h2>
          <div class="scroll"><table>
            <thead><tr><th>{{ r('f.date') }}</th><th>{{ r('child.weight') }}</th><th>{{ r('child.length') }}</th><th>{{ r('child.head') }}</th><th>{{ r('child.bmi') }}</th></tr></thead>
            <tbody>@for (m of c()!.measurements; track m.id) {
              <tr><td>{{ i.date(m.measuredOn) }}</td><td>{{ m.weightKg ?? '' }}</td><td>{{ m.lengthCm ?? '' }}</td><td>{{ m.headCm ?? '' }}</td><td>{{ bmiOf(m.weightKg, m.lengthCm) ?? '' }}</td></tr>
            } @empty { <tr><td colspan="5" class="muted">{{ r('none') }}</td></tr> }</tbody>
          </table></div>
          <app-growth-chart [lang]="i.lang()" [sex]="c()!.sex" [dob]="c()!.dateOfBirth" [measurements]="c()!.measurements" />
        </div>

        <div class="card grid"><h2>{{ r('child.immunisation') }}</h2>
          <ul class="list" data-testid="vaccines">
            @for (v of schedule(); track v.code) {
              <li><b>{{ r('vaccine.' + v.code) }}</b>
                <span class="muted">
                  @if (given(v.code); as g) { {{ r('child.given', { date: i.date(g) }) }} }
                  @else if (v.ageMonths !== null) { {{ r('child.due', { date: i.date(due(v.ageMonths)) }) }} }
                  @else { {{ r('unknown') }} }
                </span></li>
            }
          </ul>
        </div>

        <div class="card grid"><h2>{{ r('child.milestones') }}</h2>
          <p class="muted">{{ r('child.milestoneParent') }}</p>
          <ul class="list">
            @for (m of M; track m.code) {
              <li>
                <b>{{ r('milestone.' + m.code) }}</b>
                <span class="muted">{{ r('child.typical', { from: m.from, to: m.to }) }}</span>
                @if (reached(m.code); as x) { <span>{{ r('child.achieved', { date: i.date(x) }) }}</span> }
                <form class="row" (ngSubmit)="mark(m.code)">
                  <div class="field"><label [for]="'m-' + m.code">{{ r('f.date') }}</label>
                    <input [id]="'m-' + m.code" type="date" [name]="m.code" [min]="c()!.dateOfBirth" [max]="today" [(ngModel)]="draft[m.code]" /></div>
                  <button class="btn" type="submit" [disabled]="busy() || !draft[m.code] || !conn.canWrite()" [attr.data-testid]="'mark-' + m.code">{{ r('child.markReached') }}</button>
                </form>
              </li>
            }
          </ul>
          <p class="msg" [class.bad]="msg()?.bad" role="status" aria-live="polite">{{ msg()?.text }}</p>
        </div>
      }
    </section>`,
  styles: [RECORD_STYLES() + ` .msg:empty { display: none; }`],
})
export class ChildPage implements OnInit {
  i = inject(I18n);
  conn = inject(Connectivity);
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  readonly M = MILESTONES;
  readonly today = todayMy();
  c = signal<ChildRecord | null>(null);
  failed = signal(false);
  busy = signal(false);
  msg = signal<{ text: string; bad: boolean } | null>(null);
  draft: Record<string, string> = {};

  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);
  age = () => ageMonths(this.c()!.dateOfBirth, this.today);
  bmiOf = bmi;
  schedule = () => vaccinesFor(this.c()!.region);
  given = (code: string) => this.c()!.immunisations.find(x => x.vaccineCode === code)?.givenOn ?? null;
  due = (months: number) => dueDate(this.c()!.dateOfBirth, months);
  reached = (code: string) => this.c()!.milestones.find(x => x.itemCode === code)?.achievedOn ?? null;

  ngOnInit(): void { void this.load(); }

  async load(): Promise<void> {
    this.failed.set(false);
    try {
      const c = await this.api.child(this.route.snapshot.paramMap.get('id') ?? '');
      this.c.set(c);
      this.draft = Object.fromEntries(c.milestones.map(m => [m.itemCode, m.achievedOn]));
    } catch { this.failed.set(true); }
  }

  async mark(code: string): Promise<void> {
    const c = this.c();
    const on = this.draft[code];
    if (!c || !on) return;
    this.busy.set(true);
    this.msg.set(null);
    try {
      await this.api.recordMilestone(c.id, { itemCode: code, achievedOn: on });
      await this.load();
      this.msg.set({ text: this.r('saved'), bad: false });
    } catch (e) {
      void (e instanceof HttpErrorResponse);
      this.msg.set({ text: this.r('save.failed'), bad: true });
    } finally { this.busy.set(false); }
  }
}
