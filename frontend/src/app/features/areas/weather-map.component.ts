import { Component, Input, OnInit, inject } from '@angular/core';
import { Area } from '../../../services/areas.service';
import { AreaWeatherSummary, RISK_TEXT, RainRisk, WeatherService, dayLabel } from '../../../services/weather.service';
import { AreaMapComponent } from './area-map.component';
import { RISK_COLOR, dryAreaCount, weatherByArea } from './map-pins';

/**
 * Gebietskarte mit Wetter-Ampel, Tag-Auswahl und Legende (#380, #390).
 * Wird auf der Gebiete-Seite und auf der Startseite verwendet und lädt das Wetter selbst.
 * Die Überschrift kommt von außen: `<h2 mapTitle>…</h2>` wird links neben die Tag-Auswahl gesetzt.
 */
@Component({
  selector: 'app-weather-map',
  standalone: true,
  imports: [AreaMapComponent],
  template: `
    <div class="wm-head">
      <div class="wm-title"><ng-content select="[mapTitle]" /></div>
      @if (days.length > 0) {
        <div class="wm-days" role="group" aria-label="Tag für das Wetter">
          @for (d of days; track d.index) {
            <button type="button" [class.on]="day === d.index" [attr.aria-pressed]="day === d.index" (click)="selectDay(d.index)">{{ d.label }}</button>
          }
        </div>
      }
    </div>

    @if (days.length > 0) {
      <p class="wm-summary" aria-live="polite">
        <strong>{{ dryCount }}</strong> von {{ withWeather }} Gebieten {{ days[day].label === 'Heute' ? 'heute' : days[day].label === 'Morgen' ? 'morgen' : 'am ' + days[day].label }} voraussichtlich trocken
      </p>
    }

    <app-area-map [areas]="areas" [favoriteIds]="favoriteIds" [weather]="weather" [style.--map-height]="height" />

    <p class="wm-legend">
      @for (r of risks; track r) {
        <span><i class="dot" [style.background]="riskColor[r]"></i>{{ riskText[r] }}</span>
      }
      <span><i class="dot dot-none" aria-hidden="true"></i>keine Vorhersage</span>
      <span><i class="dot dot-closed" aria-hidden="true">✕</i>gesperrt</span>
      <span class="wm-source">Wetter: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a></span>
    </p>
  `,
  styles: [`
    :host { display: grid; gap: 14px; }
    .wm-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px 24px; }
    .wm-title { min-width: 0; }
    .wm-days {
      display: inline-flex; gap: 4px; padding: 4px; border-radius: 999px;
      background: var(--paper-100, #EFE8DA);
    }
    .wm-days button {
      padding: 8px 18px; border: none; border-radius: 999px; background: transparent;
      color: var(--ink-700, #3D3829); font: inherit; font-weight: 700; white-space: nowrap; cursor: pointer;
    }
    .wm-days button.on { background: var(--ink-950, #17150F); color: var(--paper-50, #F6F2EA); }
    .wm-summary { margin: 0; font-size: 15px; color: var(--ink-700, #3D3829); }
    .wm-summary strong { color: #3E6B49; font-size: 1.15em; }
    .wm-legend {
      display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin: 0;
      font-size: 13px; color: var(--ink-500, #756C53);
    }
    .wm-legend span { display: inline-flex; align-items: center; gap: 6px; }
    .dot {
      display: inline-grid; place-items: center; width: 16px; height: 16px; border-radius: 50%;
      border: 2px solid #F6F2EA; box-shadow: 0 0 0 1px #1C1A16; font-style: normal; font-size: 12px; line-height: 1; color: #F6F2EA;
    }
    .dot-none { background: #F6F2EA; }
    .dot-closed { background: #8A8578; border-radius: 4px; }
  `]
})
export class WeatherMapComponent implements OnInit {
  private weatherService = inject(WeatherService);

  @Input() areas: Area[] = [];
  @Input() favoriteIds: number[] = [];
  /** Höhe der Karte, z. B. '460px'. */
  @Input() height = '460px';

  /** Ampel pro Gebiet für den gewählten Tag – Feld statt Getter, damit die Karte nur bei Änderungen neu zeichnet. */
  weather: Record<number, RainRisk> = {};
  days: { index: number; label: string }[] = [];
  day = 0;
  dryCount = 0;
  withWeather = 0;

  readonly riskText = RISK_TEXT;
  readonly riskColor = RISK_COLOR;
  readonly risks: RainRisk[] = ['dry', 'maybe', 'rain'];

  private list: AreaWeatherSummary[] = [];

  ngOnInit(): void {
    this.weatherService.getAllAreas(3).subscribe(list => {
      this.list = list;
      const first = list.find(w => w.days.length > 0);
      this.days = (first?.days ?? []).map((d, index) => ({ index, label: dayLabel(d.date) }));
      this.selectDay(0);
    });
  }

  selectDay(index: number): void {
    this.day = index;
    this.weather = weatherByArea(this.list, index);
    this.dryCount = dryAreaCount(this.weather);
    this.withWeather = Object.keys(this.weather).length;
  }
}
