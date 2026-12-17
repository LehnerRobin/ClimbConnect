import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { WeatherKind } from '../../services/weather.service';

/** Was das Symbol zeigt: eine Wetterart oder eines der kleinen Zusatzsymbole. */
export type WeatherIconKind = WeatherKind | 'tropfen' | 'wind';

/**
 * Schlichtes Linien-Symbol fürs Wetter (#622) – ersetzt die Emojis (☁️ 🌫️ …), die je nach Gerät
 * anders, bunt und unterschiedlich groß aussahen.
 * - Größe: 1em, also wie die Schrift drumherum (bisherige font-size-Regeln gelten weiter)
 * - Farbe: Schriftfarbe (currentColor); die Sonne hat einen orangen Akzent
 * - Reine Deko: aria-hidden – die Bedeutung steht immer als Text oder aria-label daneben
 */
@Component({
  selector: 'app-weather-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false"
         fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      @switch (kind) {
        @case ('sonne') {
          <g class="sonne"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g>
        }
        @case ('heiter') {
          <g class="sonne"><circle cx="8" cy="8" r="3"/><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1M3.8 12.2l1-1"/></g>
          <path d="M9.5 20a3.2 3.2 0 0 1-.4-6.4 4.6 4.6 0 0 1 8.8-1.3 3.4 3.4 0 0 1 .6 6.7z"/>
        }
        @case ('wolke') {
          <path d="M7 19a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9.6 4.2 4.2 0 0 1 17.5 19z"/>
        }
        @case ('nebel') {
          <path d="M7 12a3.4 3.4 0 0 1 .2-6.8 4.8 4.8 0 0 1 9.2 1.3 2.8 2.8 0 0 1 .6 5.5"/>
          <path d="M4 15.5h16M6 19h12M8.5 22h7"/>
        }
        @case ('regen') {
          <path d="M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 5.6 4.2 4.2 0 0 1 17.5 15z"/>
          <path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>
        }
        @case ('schauer') {
          <g class="sonne"><circle cx="7" cy="6.5" r="2.5"/><path d="M7 1.8v1.2M2.3 6.5h1.2M3.7 3.2l.8.8M10.3 3.2l-.8.8"/></g>
          <path d="M9.5 15.5a3.2 3.2 0 0 1-.4-6.4 4.6 4.6 0 0 1 8.8-1.3 3.4 3.4 0 0 1 .6 6.7z"/>
          <path d="M11 18.5l-.9 2.5M15 18.5l-.9 2.5"/>
        }
        @case ('schnee') {
          <path d="M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 5.6 4.2 4.2 0 0 1 17.5 15z"/>
          <path d="M8 19h.01M12 18.5h.01M16 19h.01M10 22h.01M14 22h.01" stroke-width="2.4"/>
        }
        @case ('gewitter') {
          <path d="M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 5.6 4.2 4.2 0 0 1 17.5 15"/>
          <path d="M12.5 13l-2.5 4.5h3.5L11 22"/>
        }
        @case ('tropfen') {
          <path d="M12 3.5c3 4 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.5-6 5.5-10z"/>
        }
        @case ('wind') {
          <path d="M3 9h10.5a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h7"/>
        }
        @default {
          <path d="M10 14.2V5a2 2 0 0 1 4 0v9.2a3.6 3.6 0 1 1-4 0z"/>
        }
      }
    </svg>
  `,
  styles: [`
    :host { display: inline-flex; vertical-align: -0.15em; line-height: 1; }
    svg { display: block; overflow: visible; }
    .sonne { stroke: var(--amber-500, #C3791F); }
  `]
})
export class WeatherIconComponent {
  /** Welches Symbol gezeichnet wird. */
  @Input({ required: true }) kind!: WeatherIconKind;
}
