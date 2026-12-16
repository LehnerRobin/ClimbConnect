import { Component, Input } from '@angular/core';

/** Form der Platzhalter: Karte (mit Bildfläche), Listenzeile, Textzeile oder Überschrift. */
export type SkeletonVariant = 'card' | 'row' | 'text' | 'title';

/**
 * Lade-Platzhalter („Skeleton“, #507): graue Flächen in der ungefähren Form des späteren Inhalts,
 * mit sanftem Schimmer. So sieht man beim Laden schon, wie die Seite gleich aussieht, und sie
 * springt weniger, wenn die Daten kommen.
 *
 * Die Flächen sind für Screenreader unsichtbar (aria-hidden). Den Text „… wird geladen“ setzt
 * die Seite selbst – zusammen mit aria-busy am Ladebereich.
 */
@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `
    @for (i of items; track i) {
      <div class="sk" [class]="'sk sk-' + variant" aria-hidden="true">
        @if (variant === 'card') {
          <span class="sk-block sk-media"></span>
          <span class="sk-block sk-line sk-w60"></span>
          <span class="sk-block sk-line sk-w90"></span>
          <span class="sk-block sk-line sk-w40"></span>
        } @else if (variant === 'row') {
          <span class="sk-block sk-dot"></span>
          <span class="sk-row-lines">
            <span class="sk-block sk-line sk-w60"></span>
            <span class="sk-block sk-line sk-w40"></span>
          </span>
        } @else if (variant === 'title') {
          <span class="sk-block sk-title"></span>
        } @else {
          <span class="sk-block sk-line" [class.sk-w60]="i === count - 1"></span>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }
    .sk-block {
      display: block;
      border-radius: var(--radius-sm, 8px);
      /* Grundfläche + wandernder, etwas hellerer Streifen = Schimmer */
      background: linear-gradient(90deg,
        var(--paper-100, #EFE8DA) 0%, var(--paper-50, #F6F2EA) 40%, var(--paper-100, #EFE8DA) 80%);
      background-size: 300% 100%;
      animation: sk-shimmer 1.4s ease-in-out infinite;
    }
    .sk-card {
      display: grid; gap: 10px; padding-bottom: 16px;
      border-radius: var(--radius-lg, 14px); background: var(--cc-paper-card, #FFFDF8); overflow: hidden;
    }
    .sk-media { height: 160px; border-radius: 0; }
    .sk-card .sk-line { margin-inline: 16px; }
    .sk-line { height: 12px; }
    .sk-title { height: 28px; width: 55%; }
    .sk-text { display: block; margin-bottom: 10px; }
    .sk-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--cc-line, #DCD5C7); }
    .sk-dot { width: 44px; height: 44px; flex: none; border-radius: 12px; }
    .sk-row-lines { display: grid; gap: 8px; flex: 1; }
    .sk-w90 { width: 90%; } .sk-w60 { width: 60%; } .sk-w40 { width: 40%; }
    @keyframes sk-shimmer { from { background-position: 100% 0; } to { background-position: 0 0; } }
    /* Weniger Bewegung gewünscht: ruhig grau, kein Schimmer */
    @media (prefers-reduced-motion: reduce) {
      .sk-block { animation: none; background: var(--paper-100, #EFE8DA); }
    }
  `]
})
export class SkeletonComponent {
  /** Welche Form die Platzhalter haben. */
  @Input() variant: SkeletonVariant = 'text';
  /** Wie viele Platzhalter untereinander bzw. im Raster. */
  @Input() count = 1;

  /** Indizes 0 … count-1 für die Schleife im Template. */
  get items(): number[] {
    return Array.from({ length: Math.max(1, this.count) }, (_, i) => i);
  }
}
