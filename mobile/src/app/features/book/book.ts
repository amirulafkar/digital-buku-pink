import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { I18n } from '../../core/i18n';
import { Book, ageMonths, gestationWeeks, ogttOutside, rt, todayMy, urinePositive } from '../../core/records';
import { PageHeading } from '../../shared/page-heading';
import { ErrorState, Skeleton } from '../../shared/states';

/** The mother's own book, read only: her current pregnancy as the clinic recorded it, and her children. */
@Component({
  selector: 'app-book',
  imports: [PageHeading, RouterLink, Skeleton, ErrorState],
  template: `
    <section class="page" aria-labelledby="h">
      <h1 id="h" pageHeading>{{ r('title') }}</h1>
      <p class="msg" role="note"><i class="ph ph-info" aria-hidden="true"></i>{{ r('readonly') }}</p>
      @if (failed()) { <app-error [text]="r('loading.failed')" (retry)="load()" /> }
      @else if (!book()) { <app-skeleton /> }
      @else {
        @if (preg(); as p) {
          <div class="card grid" data-testid="book-pregnancy">
            <h2>{{ r('preg.header') }}</h2>
            @if (p.status === 'closed') { <p class="muted">{{ r('preg.closed') }}</p> }
            <dl>
              @if (p.edd) { <div><dt>{{ r('preg.edd') }}</dt><dd>{{ i.date(p.edd) }}</dd></div> }
              @if (p.redd) { <div><dt>{{ r('preg.redd') }}</dt><dd>{{ i.date(p.redd) }}</dd></div> }
              @if (p.lnmp && p.status === 'open') { <div><dt>{{ r('visit.weeks') }}</dt><dd>{{ r('preg.weeksToday', { weeks: weeks(p.lnmp) }) }}</dd></div> }
              @if (p.colour) { <div><dt>{{ r('colour.current') }}</dt><dd><span class="chip" [class]="'chip c-' + p.colour">{{ r('colour.' + p.colour) }}</span></dd></div> }
              @if (p.record.bloodTests?.bloodGroup) { <div><dt>{{ r('f.bloodGroup') }}</dt><dd>{{ p.record.bloodTests!.bloodGroup }} {{ p.record.bloodTests!.rhesus ? r('rhesus.' + p.record.bloodTests!.rhesus) : '' }}</dd></div> }
            </dl>
          </div>

          <div class="card grid">
            <h2>{{ r('tab.visits') }}</h2>
            <ul class="list">
              @for (v of visits(); track v.id) {
                <li>
                  <p class="when">{{ i.date(v.visitDate) }} · {{ r('place.' + v.place) }}@if (v.gestationWeeks != null) { · {{ v.gestationWeeks }}/52 }</p>
                  <p class="vals">
                    @if (v.weightKg) { <span>{{ r('visit.weight') }} {{ v.weightKg }}</span> }
                    @if (v.bpSystolic) { <span>{{ r('visit.bp') }} {{ v.bpSystolic }}/{{ v.bpDiastolic }}</span> }
                    @if (v.urineProtein) { <span [class.flag]="pos(v.urineProtein)">{{ r('visit.urineProtein') }} {{ r('urine.' + v.urineProtein) }}</span> }
                    @if (v.urineSugar) { <span [class.flag]="pos(v.urineSugar)">{{ r('visit.urineSugar') }} {{ r('urine.' + v.urineSugar) }}</span> }
                    @if (v.hbGdl) { <span>{{ r('visit.hb') }} {{ v.hbGdl }}</span> }
                    @if (v.fetalHeartRate) { <span>{{ r('visit.fhr') }} {{ v.fetalHeartRate }}</span> }
                  </p>
                  @if (v.nextAppointment) { <p class="muted">{{ r('visit.next') }}: {{ i.date(v.nextAppointment) }}</p> }
                </li>
              } @empty { <li class="muted">{{ r('none') }}</li> }
            </ul>
          </div>

          @if (p.record.tetanus?.length) {
            <div class="card grid"><h2>{{ r('sec.tetanus') }}</h2>
              <ul class="list">@for (t of p.record.tetanus!; track $index) { <li>{{ t.dose ? r('tetanus.' + t.dose) : '' }} · {{ t.date ? i.date(t.date) : r('unknown') }}</li> }</ul></div>
          }
          @if (p.record.ogtt?.length) {
            <div class="card grid"><h2>{{ r('sec.ogtt') }}</h2>
              <ul class="list">@for (o of p.record.ogtt!; track $index) {
                <li [class.flag]="ogtt(o)">{{ o.date ? i.date(o.date) : '' }} · {{ r('f.fasting') }} {{ o.fastingMmol ?? '' }} · {{ r('f.twoHour') }} {{ o.twoHourMmol ?? '' }}</li> }</ul></div>
          }
        } @else { <p class="muted">{{ r('preg.none') }}</p> }

        <div class="card grid">
          <h2>{{ r('tab.children') }}</h2>
          <ul class="list">
            @for (c of book()!.children; track c.id) {
              <li><a class="btn block" [routerLink]="['/book/child', c.id]" [attr.data-testid]="'child-' + c.id">
                <i class="ph ph-baby" aria-hidden="true"></i>{{ c.displayName }} · {{ r('child.age', { months: age(c.dateOfBirth) }) }}</a></li>
            } @empty { <li class="muted">{{ r('child.none') }}</li> }
          </ul>
        </div>
      }
    </section>`,
  styles: [RECORD_STYLES()],
})
export class BookPage implements OnInit {
  i = inject(I18n);
  private api = inject(Api);
  book = signal<Book | null>(null);
  failed = signal(false);
  preg = computed(() => { const b = this.book(); return b?.pregnancies.find(p => p.status === 'open') ?? b?.pregnancies[0] ?? null; });
  visits = computed(() => [...(this.preg()?.visits ?? [])].reverse());

  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);
  weeks = (lnmp: string) => gestationWeeks(lnmp, todayMy());
  age = (dob: string) => ageMonths(dob, todayMy());
  pos = urinePositive;
  ogtt = ogttOutside;

  ngOnInit(): void { void this.load(); }

  async load(): Promise<void> {
    this.failed.set(false);
    try { this.book.set(await this.api.book()); } catch { this.failed.set(true); }
  }
}

/** Shared styles for the two book screens. */
export function RECORD_STYLES(): string {
  return `
    .grid { display: grid; gap: .6rem; } h2 { font-size: 1.1rem; }
    dl { margin: 0; display: grid; gap: .4rem; } dl div { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
    dt { color: var(--muted); } dd { margin: 0; font-weight: 700; }
    .list { list-style: none; margin: 0; padding: 0; display: grid; gap: .6rem; }
    .list li { border-top: 1px solid var(--line); padding-top: .5rem; display: grid; gap: .25rem; }
    .list li:first-child { border-top: 0; padding-top: 0; }
    .when { font-weight: 700; } .vals { display: flex; flex-wrap: wrap; gap: .25rem .9rem; }
    .flag { color: var(--danger-ink); font-weight: 700; }
    .chip { display: inline-block; padding: .1rem .6rem; border-radius: 999px; font-weight: 700; border: 1px solid var(--line); }
    .c-red { background: #d32f2f; color: #fff; } .c-yellow { background: #fbc02d; color: #1a1a1a; }
    .c-green { background: #2e7d32; color: #fff; } .c-white { background: #fff; color: #1a1a1a; }
    table { width: 100%; border-collapse: collapse; font-size: .9rem; } th, td { text-align: left; padding: .35rem .3rem; border-bottom: 1px solid var(--line); }
    th { color: var(--muted); font-weight: 600; } .scroll { overflow-x: auto; }
    .field input { min-height: 44px; }
    .row { display: flex; gap: .5rem; align-items: end; flex-wrap: wrap; } .row .field { flex: 1 1 10rem; }
  `;
}
