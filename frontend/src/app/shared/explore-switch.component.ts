import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Umschalter „Gebiete | Routen“ im Reiter Gebiete (#378): Die Routensuche ist kein eigener
 * Menüpunkt mehr, sondern die zweite Ansicht unter „Gebiete“.
 */
@Component({
  selector: 'app-explore-switch',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="switch cc-glass" aria-label="Gebiete oder Routen">
      <a routerLink="/areas" [class.on]="active === 'areas'" [attr.aria-current]="active === 'areas' ? 'page' : null">Gebiete</a>
      <a routerLink="/routes" [class.on]="active === 'routes'" [attr.aria-current]="active === 'routes' ? 'page' : null">Routen suchen</a>
    </nav>
  `,
  styles: [`
    .switch { display: inline-flex; gap: 4px; padding: 4px; border-radius: 999px; }
    a {
      padding: 7px 16px;
      border-radius: 999px;
      color: var(--paper-200);
      font-weight: 700;
      font-size: 0.9rem;
      text-decoration: none;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    a:hover { color: var(--paper-0); background: rgba(255, 255, 255, 0.1); }
    a.on { background: var(--amber-500); color: var(--ink-950); }
  `]
})
export class ExploreSwitchComponent {
  /** Welche Ansicht gerade offen ist. */
  @Input() active: 'areas' | 'routes' = 'areas';
}
