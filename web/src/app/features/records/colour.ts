import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Api } from '../../core/api';
import { I18n } from '../../core/i18n';
import { Connectivity } from '../../core/poll';
import { CODES, FACTORS, Pregnancy, factorLabel, rt } from '../../core/records';
import { FORM_STYLES } from './form.css';

/**
 * Colour code (book sections 17 and 28). Staff pick the colour and tick the factors from the paper checklist;
 * the app never suggests or works out a colour. Every change is kept as history.
 */
@Component({
  selector: 'app-colour',
  imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <div class="panel">
      <h2>{{ r('colour.current') }}</h2>
      @if (pregnancy().colour; as c) {
        <p><span class="chip" [class]="'chip c-' + c" data-testid="colour-current">{{ r('colour.' + c) }}</span>
          {{ r('phase.' + pregnancy().colourPhase) }}</p>
      } @else { <p class="muted">{{ r('colour.none') }}</p> }
      <p class="muted">{{ r('colour.staffOnly') }}</p>
    </div>

    @if (!ro()) {
      <form class="panel" (ngSubmit)="save()">
        <h2>{{ r('colour.set') }}</h2>
        <div class="row">
          <mat-form-field appearance="outline"><mat-label>{{ r('colour.phase') }}</mat-label>
            <mat-select name="ph" [ngModel]="phase()" (ngModelChange)="setPhase($event)">
              @for (p of C.phases; track p) { <mat-option [value]="p">{{ r('phase.' + p) }}</mat-option> }</mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ r('colour.pick') }}</mat-label>
            <mat-select name="co" [ngModel]="colour()" (ngModelChange)="colour.set($event); factors.set([])" data-testid="colour-pick">
              @for (c of colours(); track c) { <mat-option [value]="c">{{ r('colour.' + c) }}</mat-option> }</mat-select></mat-form-field>
        </div>
        @if (options().length) {
          <p class="muted">{{ r('colour.factors') }}</p>
          <div class="checks">
            @for (f of options(); track f) {
              <label><input type="checkbox" [checked]="factors().includes(f)" (change)="toggle(f, $any($event.target).checked)" />{{ label(f) }}</label>
            }
          </div>
        }
        <mat-form-field appearance="outline"><mat-label>{{ r('colour.note') }}</mat-label>
          <textarea matInput name="nt" rows="2" maxlength="500" [(ngModel)]="note"></textarea></mat-form-field>
        <div class="acts"><button mat-flat-button type="submit" [disabled]="busy() || !colour()" data-testid="save-colour">
          <i class="ph ph-floppy-disk" aria-hidden="true"></i>{{ r('save') }}</button></div>
        <p class="msg" [class.bad]="msg()?.bad" role="status" aria-live="polite">{{ msg()?.text }}</p>
      </form>
    }

    <div class="panel">
      <h2>{{ r('colour.history') }}</h2>
      <ul class="list">
        @for (h of history(); track h.id) {
          <li class="item">
            <div><span class="chip" [class]="'chip c-' + h.colour">{{ r('colour.' + h.colour) }}</span> {{ r('phase.' + h.phase) }} · {{ i.dateTime(h.createdAt) }}</div>
            @if (h.factors.length) { <div class="muted">{{ factorText(h.factors) }}</div> }
            @if (h.note) { <div>{{ h.note }}</div> }
          </li>
        } @empty { <li class="muted">{{ r('none') }}</li> }
      </ul>
    </div>`,
  styles: [FORM_STYLES + ` :host { display: grid; gap: 1rem; } .panel p { margin: 0; }`],
})
export class ColourPanel {
  i = inject(I18n);
  private api = inject(Api);
  private conn = inject(Connectivity);
  pregnancy = input.required<Pregnancy>();
  changed = output<void>();

  readonly C = CODES;
  phase = signal<string>('antenatal');
  colour = signal<string | null>(null);
  factors = signal<string[]>([]);
  note = '';
  busy = signal(false);
  msg = signal<{ text: string; bad: boolean } | null>(null);

  colours = computed(() => (this.phase() === 'postnatal' ? CODES.postnatalColours : CODES.colours) as readonly string[]);
  options = computed(() => FACTORS[`${this.phase()}:${this.colour()}`] ?? []);
  history = computed(() => [...this.pregnancy().colours].reverse());

  r = (k: string, p?: Record<string, string | number>) => rt(this.i.lang(), k, p);
  ro = () => this.pregnancy().status === 'closed' || !this.conn.canWrite();
  label = (f: string) => factorLabel(this.i.lang(), f);
  factorText = (fs: string[]) => fs.map(f => this.label(f)).join('; ');

  setPhase(p: string): void {
    this.phase.set(p);
    if (!this.colours().includes(this.colour() ?? '')) this.colour.set(null);
    this.factors.set([]);
  }

  toggle(f: string, on: boolean): void {
    this.factors.update(list => (on ? [...list.filter(x => x !== f), f] : list.filter(x => x !== f)));
  }

  async save(): Promise<void> {
    const colour = this.colour();
    if (!colour) return;
    this.busy.set(true);
    this.msg.set(null);
    try {
      await this.api.setColour(this.pregnancy().id, { phase: this.phase(), colour, factors: this.factors(), note: this.note.trim() || null });
      this.colour.set(null);
      this.factors.set([]);
      this.note = '';
      this.msg.set({ text: this.r('saved'), bad: false });
      this.changed.emit();
    } catch { this.msg.set({ text: this.r('save.failed'), bad: true }); }
    finally { this.busy.set(false); }
  }
}
