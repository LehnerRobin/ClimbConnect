import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Symbol eines leeren Bereichs. */
export type EmptyStateIcon = 'calendar' | 'mountain' | 'search';

/**
 * Einheitlicher leerer Zustand (#497): Symbol, ein kurzer Satz und – wenn es eine sinnvolle
 * nächste Aktion gibt – ein Knopf dorthin. Ersetzt reine „noch nichts da“-Texte.
 *
 * Nutzt die bestehenden `cc-state`-Styles, damit leere Bereiche aussehen wie bisher, nur mit Aktion.
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="cc-state empty-state" role="status">
      <svg class="empty-icon" viewBox="0 0 24 24" aria-hidden="true">
        @switch (icon) {
          @case ('calendar') {
            <rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" />
          }
          @case ('search') {
            <circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" />
          }
          @default {
            <path d="M2.5 19.5 9.5 8l4 6 2.5-3.5 5.5 9Z" />
          }
        }
      </svg>
      @if (title) { <h3 class="cc-h3 empty-title">{{ title }}</h3> }
      <p class="cc-small empty-text">{{ text }}</p>
      @if (actionLabel && actionLink) {
        <a class="cc-btn cc-btn-sm" [routerLink]="actionLink" [queryParams]="actionQuery">{{ actionLabel }}</a>
      }
    </div>
  `,
  styles: [`
    .empty-icon {
      width: 34px; height: 34px;
      fill: none; stroke: var(--cc-muted, #3F3B33); stroke-width: 1.6;
      stroke-linecap: round; stroke-linejoin: round;
    }
    .empty-title, .empty-text { margin: 0; }
  `]
})
export class EmptyStateComponent {
  /** Symbol über dem Text. */
  @Input() icon: EmptyStateIcon = 'mountain';
  /** Optionale fette Zeile, z. B. „Noch keine Session geplant“. */
  @Input() title = '';
  /** Ein kurzer Satz, was hier fehlt bzw. was man tun kann. */
  @Input({ required: true }) text = '';
  /** Beschriftung des Knopfs zur nächsten Aktion; ohne Beschriftung kein Knopf. */
  @Input() actionLabel = '';
  /** Ziel des Knopfs (routerLink). */
  @Input() actionLink: string | unknown[] | null = null;
  /** Optionale Query-Parameter für das Ziel. */
  @Input() actionQuery: Record<string, string> | null = null;
}
