import { Component, Input } from '@angular/core';

/** Schweregrad einer freigegebenen Warnung, wie ihn die Routenlisten liefern (#317). */
export type WarningSeverity = 'Low' | 'Medium' | 'High';

/**
 * Kleine Symbole neben dem Routennamen in Listen (#317):
 * ⚠ bei einer freigegebenen Safety-Warnung (Farbe nach Schweregrad) und ein Topo-Symbol,
 * wenn die Route auf einem Wandfoto eingezeichnet ist. Beide mit Alternativtext.
 */
@Component({
  selector: 'app-route-badges',
  standalone: true,
  template: `
    @if (warningSeverity) {
      <span [class]="'badge warn warn-' + warningSeverity.toLowerCase()"
            role="img" [attr.aria-label]="warningLabel" [title]="warningLabel">⚠</span>
    }
    @if (popular) {
      <span class="badge popular" role="img" aria-label="Beliebt – eine der meistbegangenen Routen im Sektor"
            title="Beliebt – eine der meistbegangenen Routen im Sektor">★ beliebt</span>
    }
    @if (hasTopoLine) {
      <span class="badge topo" role="img" aria-label="Im Topo eingezeichnet" title="Im Topo eingezeichnet">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <path d="M8 19c1-4 4-5 3-9s2-5 4-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      </span>
    }
  `,
  styles: [`
    :host { display: inline-flex; gap: 0.3rem; align-items: center; margin-left: 0.4rem; vertical-align: middle; }
    .badge { display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
    .warn { font-size: 0.95rem; }
    .warn-high   { color: #B2401C; }
    .warn-medium { color: #B9770E; }
    .warn-low    { color: #8A8F5A; }
    .topo { color: #5B6B7A; }
    .popular { padding: 0.1rem 0.4rem; border-radius: 999px; background: #FBEFD9; color: #8A5A00; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.02em; white-space: nowrap; }
    .topo svg { width: 1rem; height: 1rem; }
  `]
})
export class RouteBadgesComponent {
  @Input() warningSeverity?: WarningSeverity | string | null;
  @Input() hasTopoLine?: boolean | null;
  /** Eine der meistbegangenen Routen im Sektor (#325). */
  @Input() popular?: boolean | null;

  /** Vorlesbarer Text, z. B. „Warnung: hoher Schweregrad". */
  get warningLabel(): string {
    switch (this.warningSeverity) {
      case 'High':   return 'Warnung: hoher Schweregrad';
      case 'Medium': return 'Warnung: mittlerer Schweregrad';
      default:       return 'Warnung: niedriger Schweregrad';
    }
  }
}
