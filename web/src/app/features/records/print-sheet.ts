import { Component, DestroyRef, ElementRef, inject, input } from '@angular/core';
import { Book, ChildRecord, Pregnancy, RecLang, ageMonths, factorLabel, rt } from '../../core/records';

/**
 * Print-only copy of the book: hidden on screen, shown by the global print styles (styles.scss).
 * Plain black on white so it reads on any printer. It carries the not-MOH notice and the printed date.
 * The element moves itself to the end of <body>, so print styles can hide the whole app shell with display: none
 * and the sheet starts on page one with no blank pages from the hidden screen layout.
 */
@Component({
  selector: 'app-print-sheet',
  template: `
    <article class="sheet" data-testid="print-sheet">
      <header>
        <h1>{{ r('print.title') }}</h1>
        <p class="notice">{{ r('print.notMoh') }}</p>
        <p><b>{{ book().displayName }}</b> · {{ r('print.printed', { date: today() }) }}</p>
      </header>

      @if (pregnancy(); as p) {
        <section>
          <h2>{{ r('tab.mother') }}</h2>
          <dl class="facts">
            <div><dt>{{ r('preg.registrationNo') }}</dt><dd>{{ p.registrationNo ?? '' }}</dd></div>
            <div><dt>{{ r('preg.lnmp') }}</dt><dd>{{ p.lnmp ?? '' }}@if (p.lnmpUncertain) { (?) }</dd></div>
            <div><dt>{{ r('preg.edd') }}</dt><dd>{{ p.edd ?? '' }}</dd></div>
            <div><dt>{{ r('preg.redd') }}</dt><dd>{{ p.redd ?? '' }}</dd></div>
            <div><dt>{{ r('preg.gravida') }}</dt><dd>{{ p.gravida ?? '' }}</dd></div>
            <div><dt>{{ r('preg.paraBirths') }}</dt><dd>{{ p.paraBirths ?? '' }}</dd></div>
            <div><dt>{{ r('preg.paraLosses') }}</dt><dd>{{ p.paraLosses ?? '' }}</dd></div>
            <div><dt>{{ r('preg.height') }}</dt><dd>{{ p.heightCm ?? '' }}</dd></div>
            <div><dt>{{ r('preg.prePregnancyWeight') }}</dt><dd>{{ p.prePregnancyWeightKg ?? '' }}</dd></div>
            <div><dt>{{ r('preg.bookingWeight') }}</dt><dd>{{ p.bookingWeightKg ?? '' }}</dd></div>
            <div><dt>{{ r('colour.current') }}</dt><dd>{{ p.colour ? r('colour.' + p.colour) : '' }}</dd></div>
          </dl>
        </section>

        <section>
          <h2>{{ r('tab.visits') }}</h2>
          <table>
            <thead><tr>
              <th>{{ r('visit.date') }}</th><th>{{ r('visit.place') }}</th><th>{{ r('visit.weeks') }}</th><th>{{ r('visit.weight') }}</th>
              <th>{{ r('visit.bp') }}</th><th>{{ r('visit.urineProtein') }}</th><th>{{ r('visit.urineSugar') }}</th><th>{{ r('visit.hb') }}</th>
              <th>{{ r('visit.fundal') }}</th><th>{{ r('visit.presentation') }}</th><th>{{ r('visit.fhr') }}</th><th>{{ r('visit.next') }}</th>
            </tr></thead>
            <tbody>
              @for (v of p.visits; track v.id) {
                <tr>
                  <td>{{ v.visitDate }}</td><td>{{ r('place.' + v.place) }}</td><td>{{ v.gestationWeeks ?? '' }}</td><td>{{ v.weightKg ?? '' }}</td>
                  <td>@if (v.bpSystolic) { {{ v.bpSystolic }}/{{ v.bpDiastolic }} }</td>
                  <td>{{ v.urineProtein ? r('urine.' + v.urineProtein) : '' }}</td><td>{{ v.urineSugar ? r('urine.' + v.urineSugar) : '' }}</td>
                  <td>{{ v.hbGdl ?? '' }}</td><td>{{ v.fundalHeightCm ?? '' }}</td>
                  <td>{{ v.presentation ? r('presentation.' + v.presentation) : '' }}</td><td>{{ v.fetalHeartRate ?? '' }}</td><td>{{ v.nextAppointment ?? '' }}</td>
                </tr>
              } @empty { <tr><td colspan="12">{{ r('none') }}</td></tr> }
            </tbody>
          </table>
        </section>

        <section>
          <h2>{{ r('colour.history') }}</h2>
          <ul>
            @for (c of p.colours; track c.id) {
              <li>{{ c.createdAt.slice(0, 10) }}: {{ r('colour.' + c.colour) }} ({{ r('phase.' + c.phase) }})@if (c.factors.length) { . {{ factors(c.factors) }} }@if (c.note) { . {{ c.note }} }</li>
            } @empty { <li>{{ r('colour.none') }}</li> }
          </ul>
        </section>
      }

      @if (kids().length) {
        <section>
          <h2>{{ r('tab.children') }}</h2>
          @for (k of kids(); track k.id) {
            <div class="kid">
              <h3>{{ k.displayName }}</h3>
              <p>{{ r('sex.' + k.sex) }} · {{ r('print.born', { date: k.dateOfBirth }) }} · {{ r('child.age', { months: age(k) }) }}</p>
              @if (latest(k); as m) {
                <p><b>{{ r('print.latest') }}:</b> {{ m.measuredOn }}.
                  @if (m.weightKg != null) { {{ r('child.weight') }} {{ m.weightKg }}. }
                  @if (m.lengthCm != null) { {{ r('child.length') }} {{ m.lengthCm }}. }
                  @if (m.headCm != null) { {{ r('child.head') }} {{ m.headCm }}. }</p>
              }
              <p><b>{{ r('print.doses') }}:</b>
                @for (d of k.immunisations; track d.id; let last = $last) { {{ r('vaccine.' + d.vaccineCode) }} {{ d.givenOn }}@if (!last) { ; } }
                @empty { {{ r('none') }} }</p>
            </div>
          }
        </section>
      }
      <footer><p class="notice">{{ r('print.notMoh') }}</p></footer>
    </article>
  `,
  styles: [`
    :host { display: none; }
    .sheet { color: #000; background: #fff; font: 11pt/1.4 var(--font-ui), sans-serif; }
    h1 { font-size: 16pt; margin: 0 0 4pt; }
    h2 { font-size: 13pt; margin: 12pt 0 4pt; border-bottom: 1px solid #000; }
    h3 { font-size: 11.5pt; margin: 6pt 0 2pt; }
    p { margin: 2pt 0; }
    .notice { font-weight: 700; border: 1px solid #000; padding: 3pt 6pt; display: inline-block; }
    .facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3pt 12pt; margin: 0; }
    .facts dt { font-size: 9pt; }
    .facts dd { margin: 0; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 9pt; }
    th, td { border: 1px solid #000; padding: 2pt 3pt; text-align: left; vertical-align: top; }
    thead { display: table-header-group; }
    tr, .kid { break-inside: avoid; }
    ul { margin: 0; padding-left: 14pt; }
    footer { margin-top: 12pt; }
  `],
})
export class PrintSheet {
  lang = input.required<RecLang>();
  book = input.required<Book>();
  pregnancy = input<Pregnancy | null>(null);
  kids = input<ChildRecord[]>([]);
  today = input.required<string>();

  constructor() {
    const el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    if (typeof document !== 'undefined') document.body.appendChild(el);
    inject(DestroyRef).onDestroy(() => el.remove());
  }

  r = (k: string, p?: Record<string, string | number>) => rt(this.lang(), k, p);
  factors = (codes: string[]) => codes.map(c => factorLabel(this.lang(), c)).join(', ');
  age = (k: ChildRecord) => ageMonths(k.dateOfBirth, this.today());
  latest = (k: ChildRecord) => [...k.measurements].sort((a, b) => b.measuredOn.localeCompare(a.measuredOn))[0] ?? null;
}
