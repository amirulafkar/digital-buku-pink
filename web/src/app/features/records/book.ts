import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { Api } from '../../core/api';
import { I18n } from '../../core/i18n';
import { Book, ChildRecord, Pregnancy, rt, todayMy } from '../../core/records';
import { ErrorState, Skeleton } from '../../shared/states';
import { ChildrenPanel } from './children';
import { ColourPanel } from './colour';
import { MotherForm } from './mother';
import { PrintSheet } from './print-sheet';
import { VisitsPanel } from './visits';

/** Error code the API sent ({ code, message }), or null. */
export function apiCode(e: unknown): string | null {
  return e instanceof HttpErrorResponse && e.error && typeof e.error.code === 'string' ? e.error.code : null;
}

/** One mother's book: the open pregnancy (or the latest closed one), its visits and colour code, and her children. */
@Component({
  selector: 'app-book',
  imports: [MatButtonModule, MatTabsModule, Skeleton, ErrorState, MotherForm, VisitsPanel, ColourPanel, ChildrenPanel, PrintSheet],
  template: `
    @switch (state()) {
      @case ('loading') { <app-skeleton [count]="3" /> }
      @case ('error') { <app-error [text]="r('loading.failed')" (retry)="load()" /> }
      @default {
        @if (book(); as b) {
          <header class="who">
            <div>
              <h2 data-testid="book-name">{{ b.displayName }}</h2>
              <p class="muted">{{ r('synthetic') }}</p>
            </div>
            <button mat-stroked-button type="button" [disabled]="printing()" (click)="print()" data-testid="print-book">
              <i class="ph ph-printer" aria-hidden="true"></i>{{ r('print.button') }}</button>
          </header>
          <app-print-sheet [lang]="i.lang()" [book]="b" [pregnancy]="current()" [kids]="kids()" [today]="today" />
          <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms" [(selectedIndex)]="tab">
            <mat-tab [label]="r('tab.mother')">
              <div class="tab">
                @if (closed().length) {
                  <div class="acts pick">
                    @if (open()) { <button mat-stroked-button type="button" [class.on]="chosen() === open()!.id" (click)="chosen.set(open()!.id)">{{ r('tab.mother') }}</button> }
                    @for (p of closed(); track p.id) {
                      <button mat-stroked-button type="button" [class.on]="chosen() === p.id" (click)="chosen.set(p.id)">{{ r('preg.closed') }} {{ p.edd ?? p.createdAt.slice(0, 10) }}</button>
                    }
                  </div>
                }
                @if (current(); as p) {
                  <app-mother-form [pregnancy]="p" (changed)="load()" />
                } @else {
                  <div class="panel">
                    <p>{{ r('preg.none') }}</p>
                    <div><button mat-flat-button type="button" [disabled]="busy()" (click)="start()" data-testid="start-pregnancy">
                      <i class="ph ph-plus" aria-hidden="true"></i>{{ r('preg.start') }}</button></div>
                    @if (msg()) { <p class="msg bad" role="alert">{{ msg() }}</p> }
                  </div>
                }
              </div>
            </mat-tab>
            <mat-tab [label]="r('tab.visits')">
              <div class="tab">
                @if (current(); as p) { <app-visits [pregnancy]="p" (changed)="load()" /> } @else { <p class="muted">{{ r('preg.none') }}</p> }
              </div>
            </mat-tab>
            <mat-tab [label]="r('tab.colour')">
              <div class="tab">
                @if (current(); as p) { <app-colour [pregnancy]="p" (changed)="load()" /> } @else { <p class="muted">{{ r('preg.none') }}</p> }
              </div>
            </mat-tab>
            <mat-tab [label]="r('tab.children')">
              <div class="tab"><app-children [patientId]="b.patientId" [children]="b.children" [pregnancyId]="open()?.id ?? null" (changed)="load()" /></div>
            </mat-tab>
          </mat-tab-group>
        }
      }
    }`,
  styles: [`
    .who { margin-bottom: .5rem; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: .75rem; }
    .who button { min-height: 44px; }
    .who h2 { margin: 0; font-family: var(--font-head); font-size: 1.5rem; }
    .muted { color: var(--muted); margin: 0; }
    .tab { padding: 1rem 0; display: grid; gap: 1rem; }
    .panel { padding: 1.25rem; border: 1px solid var(--card-edge); border-radius: var(--r-3); background: var(--surface); box-shadow: var(--neu-raised); display: grid; gap: .75rem; }
    .panel p { margin: 0; }
    .acts { display: flex; gap: .5rem; flex-wrap: wrap; }
    .acts button { min-height: 44px; }
    .pick .on { border-color: var(--accent-ink-strong); font-weight: 700; }
    button i { margin-right: .35rem; }
    .msg.bad { color: var(--danger-ink); font-weight: 600; }
  `],
})
export class BookView {
  i = inject(I18n);
  private api = inject(Api);
  patientId = input.required<string>();

  book = signal<Book | null>(null);
  state = signal<'loading' | 'error' | 'done'>('loading');
  busy = signal(false);
  msg = signal<string | null>(null);
  chosen = signal<string | null>(null);
  kids = signal<ChildRecord[]>([]);
  printing = signal(false);
  readonly today = todayMy();
  tab = 0;

  open = computed(() => this.book()?.pregnancies.find(p => p.status === 'open') ?? null);
  closed = computed(() => this.book()?.pregnancies.filter(p => p.status === 'closed') ?? []);
  current = computed<Pregnancy | null>(() => {
    const all = this.book()?.pregnancies ?? [];
    return all.find(p => p.id === this.chosen()) ?? this.open() ?? all[0] ?? null;
  });

  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);

  constructor() { effect(() => { this.patientId(); untracked(() => { this.chosen.set(null); this.kids.set([]); void this.load(); }); }); }

  async load(): Promise<void> {
    if (!this.book()) this.state.set('loading');
    try { this.book.set(await this.api.book(this.patientId())); this.state.set('done'); }
    catch { this.state.set('error'); }
  }

  /** Loads every child's full record for the sheet, then opens the browser's print dialog. */
  async print(): Promise<void> {
    const b = this.book();
    if (!b) return;
    this.printing.set(true);
    try {
      const got = await Promise.allSettled(b.children.map(c => this.api.child(c.id)));
      this.kids.set(got.flatMap(g => (g.status === 'fulfilled' ? [g.value] : [])));
    } finally { this.printing.set(false); }
    requestAnimationFrame(() => setTimeout(() => window.print(), 0));
  }

  async start(): Promise<void> {
    this.busy.set(true);
    this.msg.set(null);
    try { await this.api.createPregnancy(this.patientId(), { record: {} }); await this.load(); }
    catch { this.msg.set(this.r('save.failed')); }
    finally { this.busy.set(false); }
  }
}
