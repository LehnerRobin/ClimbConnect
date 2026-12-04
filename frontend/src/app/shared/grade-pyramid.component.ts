import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { GradePyramidRow, StyleSplit } from '../../services/user.service';

/** Ein Abschnitt eines gestapelten Balkens. */
export interface BarPart {
  key: 'onsight' | 'flash' | 'redpoint';
  label: string;
  count: number;
  /** Anteil in Prozent (0–100). */
  percent: number;
}

/** Reihenfolge und Namen der Begehungsarten – beste zuerst. */
export const STYLE_PARTS: { key: BarPart['key']; label: string }[] = [
  { key: 'onsight', label: 'Onsight' },
  { key: 'flash', label: 'Flash' },
  { key: 'redpoint', label: 'Rotpunkt' }
];

/**
 * Teilt einen Wert in Onsight/Flash/Rotpunkt auf, Prozent bezogen auf `of`
 * (bei der Pyramide: der längste Balken, beim Gesamtbalken: alle Routen).
 */
export function barParts(row: StyleSplit, of: number): BarPart[] {
  const base = Math.max(1, of);
  return STYLE_PARTS
    .map(p => ({ ...p, count: row[p.key], percent: (row[p.key] / base) * 100 }))
    .filter(p => p.count > 0);
}

/**
 * Grad-Pyramide (#356): pro Grad ein Balken, mittig wie eine Pyramide – schwerster Grad oben.
 * Jeder Balken ist nach der besten Begehung aufgeteilt (Onsight, Flash, Rotpunkt).
 * Darunter die Aufteilung aller gekletterten Routen nach Begehungsart.
 */
@Component({
  selector: 'app-grade-pyramid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="legend" aria-hidden="true">
      @for (p of styles; track p.key) {
        <span class="legend-item"><i [class]="'dot ' + p.key"></i>{{ p.label }}</span>
      }
    </div>

    <ol class="pyramid" aria-label="Gekletterte Routen pro Grad">
      @for (row of rows; track row.grade) {
        <li class="row">
          <span class="grade">{{ row.grade }}</span>
          <span class="track">
            <span class="bar" [style.width.%]="(row.total / max) * 100">
              @for (part of parts(row); track part.key) {
                <span [class]="'part ' + part.key" [style.flex-grow]="part.count"
                      [attr.title]="part.label + ': ' + part.count"></span>
              }
            </span>
          </span>
          <span class="count tnum">{{ row.total }}</span>
          <span class="sr-only">{{ describe(row) }}</span>
        </li>
      }
    </ol>

    @if (split && splitTotal > 0) {
      <div class="split">
        <p class="split-title">Wie geklettert</p>
        <div class="split-bar" role="img" [attr.aria-label]="splitLabel">
          @for (part of splitParts; track part.key) {
            <span [class]="'part ' + part.key" [style.width.%]="part.percent"></span>
          }
        </div>
        <ul class="split-legend">
          @for (part of splitParts; track part.key) {
            <li><i [class]="'dot ' + part.key"></i><strong class="tnum">{{ part.percent | number:'1.0-0' }} %</strong> {{ part.label }} <span class="muted">({{ part.count }})</span></li>
          }
        </ul>
      </div>
    }
  `,
  imports: [DecimalPipe],
  styles: [`
    :host { display: flex; flex-direction: column; gap: 18px; }
    .legend, .split-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.85rem; color: var(--cc-soft); }
    .legend-item { display: inline-flex; align-items: center; gap: 6px; }
    .dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; }
    .onsight  { background: var(--cc-teal); }
    .flash    { background: var(--cc-accent); }
    .redpoint { background: var(--cc-rust); }
    .pyramid { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .row { display: grid; grid-template-columns: 3.4em 1fr 2.2em; align-items: center; gap: 10px; }
    .grade { font-weight: 800; text-align: right; }
    .track { display: flex; justify-content: center; }
    .bar { display: flex; min-width: 6px; height: 20px; border-radius: 5px; overflow: hidden; }
    .part { display: block; min-width: 3px; }
    .count { font-weight: 700; color: var(--cc-soft); }
    .split { display: grid; gap: 8px; }
    .split-title { margin: 0; font-weight: 800; }
    .split-bar { display: flex; height: 14px; border-radius: 999px; overflow: hidden; background: var(--cc-paper-dim); }
    .split-legend { list-style: none; margin: 0; padding: 0; }
    .split-legend li { display: inline-flex; align-items: center; gap: 6px; }
    .muted { color: var(--cc-soft); }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  `]
})
export class GradePyramidComponent {
  /** Balken, schwerster Grad zuerst (so liefert sie das Backend). */
  @Input() rows: GradePyramidRow[] = [];
  /** Aufteilung aller gekletterten Routen. */
  @Input() split: StyleSplit | null | undefined = null;

  readonly styles = STYLE_PARTS;

  /** Längster Balken = 100 %. */
  get max(): number {
    return Math.max(1, ...this.rows.map(r => r.total));
  }

  get splitTotal(): number {
    return this.split ? this.split.onsight + this.split.flash + this.split.redpoint : 0;
  }

  get splitParts(): BarPart[] {
    return this.split ? barParts(this.split, this.splitTotal) : [];
  }

  get splitLabel(): string {
    return this.splitParts.map(p => `${p.label} ${Math.round(p.percent)} %`).join(', ');
  }

  parts(row: GradePyramidRow): BarPart[] {
    return barParts(row, row.total);
  }

  /** Text für Screenreader, z. B. "6a: 3 Routen – 1 Onsight, 2 Rotpunkt". */
  describe(row: GradePyramidRow): string {
    const detail = this.parts(row).map(p => `${p.count} ${p.label}`).join(', ');
    return `${row.grade}: ${row.total} ${row.total === 1 ? 'Route' : 'Routen'} – ${detail}`;
  }
}
