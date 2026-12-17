import { Component, Input, OnChanges, inject } from '@angular/core';
import { WeatherIconComponent } from './weather-icon.component';
import { DecimalPipe } from '@angular/common';
import { DailyWeather, RISK_TEXT, WeatherForecast, WeatherService, dayLabel, rainRisk, weatherIcon } from '../../services/weather.service';

/**
 * Wetter beim Gebiet (#348): jetzt und die nächsten 7 Tage. Daten von Open-Meteo über unser
 * Backend. Ohne Koordinaten oder bei einem Ausfall wird der Bereich einfach nicht angezeigt.
 */
@Component({
  selector: 'app-area-weather',
  standalone: true,
  imports: [DecimalPipe, WeatherIconComponent],
  template: `
    @if (forecast; as w) {
      <section class="cc-card weather" aria-labelledby="weather-title">
        <div class="head">
          <div>
            <p class="cc-eyebrow">Wetter</p>
            <h2 id="weather-title" class="cc-h3">Jetzt & <em>7 Tage</em></h2>
          </div>
          <div class="now" [attr.aria-label]="'Jetzt: ' + w.current.description + ', ' + (w.current.temperature | number:'1.0-0') + ' Grad'">
            <span class="now-icon"><app-weather-icon [kind]="icon(w.current.weatherCode)" /></span>
            <span class="now-temp tnum">{{ w.current.temperature | number:'1.0-0' }}°</span>
            <span class="now-text">{{ w.current.description }}<br><small>Wind {{ w.current.windSpeed | number:'1.0-0' }} km/h</small></span>
          </div>
        </div>

        <ol class="days">
          @for (d of w.days; track d.date) {
            <li class="day" [class]="'day ' + risk(d)"
                [attr.aria-label]="label(d.date) + ': ' + d.description + ', ' + (d.tempMin | number:'1.0-0') + ' bis ' + (d.tempMax | number:'1.0-0') + ' Grad, Regen ' + (d.precipitationProbability ?? 0) + ' Prozent, ' + riskText[risk(d)]">
              <span class="day-name">{{ label(d.date) }}</span>
              <span class="day-icon" [title]="d.description"><app-weather-icon [kind]="icon(d.weatherCode)" /></span>
              <span class="day-temp tnum"><strong>{{ d.tempMax | number:'1.0-0' }}°</strong> {{ d.tempMin | number:'1.0-0' }}°</span>
              <span class="day-rain tnum" aria-hidden="true">
                <app-weather-icon kind="tropfen" /> {{ d.precipitationProbability ?? 0 }}%
                @if (d.precipitationSum >= 0.1) { <small>{{ d.precipitationSum | number:'1.0-1' }} mm</small> }
              </span>
              <span class="day-wind tnum" aria-hidden="true"><app-weather-icon kind="wind" /> {{ d.windSpeedMax | number:'1.0-0' }}</span>
            </li>
          }
        </ol>
        <p class="note">
          <span class="key dry">trocken</span>
          <span class="key maybe">Regen/Frost möglich</span>
          <span class="key rain">Regentag/Eis</span>
          · Daten: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a></p>
      </section>
    }
  `,
  styles: [`
    /* Alles im Kasten richtet sich nach der Breite des Kastens (Container Queries, cqi = 1 % der Breite) */
    :host { display: block; container-type: inline-size; }
    .weather { display: grid; gap: clamp(8px, 3cqi, 14px); }
    .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px; }
    .now { display: flex; align-items: center; gap: 10px; }
    .now-icon { font-size: clamp(24px, 7cqi, 34px); line-height: 1; }
    .now-temp { font-size: clamp(22px, 6.5cqi, 32px); font-weight: 700; }
    .now-text { font-size: clamp(12px, 3cqi, 14px); line-height: 1.3; }
    /* <small> wäre sonst ca. 83 % = 10 px – mindestens 12 px (#505) */
    .now-text small, .day-rain small { font-size: max(12px, 0.85em); }
    .now-text small { color: var(--ink-500, #756C53); }
    /* 7 Tage immer in einer Reihe – die Kästchen werden mit dem Kasten kleiner statt umzubrechen */
    .days { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: clamp(3px, 1cqi, 6px); }
    .day {
      display: grid; justify-items: center; align-content: start; gap: 4px; min-width: 0;
      padding: clamp(6px, 1.6cqi, 10px) 2px;
      border-radius: clamp(8px, 2cqi, 12px); background: var(--paper-50, #F6F2EA); border: 2px solid transparent;
      font-size: clamp(12px, 2.3cqi, 13px); text-align: center;
    }
    .day.dry   { border-color: var(--pine-500, #3E6B49); background: var(--pine-100, #DCE8DA); }
    .day.maybe { border-color: #D98A1E; background: #FBEBD3; }
    .day.rain  { border-color: #B3261E; background: #F6DAD7; }
    .note { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .key { display: inline-flex; align-items: center; gap: 4px; }
    .key::before { content: ''; width: 12px; height: 12px; border-radius: 4px; border: 2px solid; }
    .key.dry::before   { border-color: var(--pine-500, #3E6B49); background: var(--pine-100, #DCE8DA); }
    .key.maybe::before { border-color: #D98A1E; background: #FBEBD3; }
    .key.rain::before  { border-color: #B3261E; background: #F6DAD7; }
    .day-name { font-weight: 700; }
    .day-icon { font-size: clamp(16px, 4.5cqi, 24px); line-height: 1; }
    .day-temp, .day-rain { white-space: nowrap; }
    /* Temperatur ist der wichtigste Wert im Tageskästchen (#505) */
    .day-temp { font-weight: 700; }
    /* Schmaler Kasten: Details weglassen, damit nichts überläuft */
    @container (max-width: 520px) {
      .day-wind, .day-rain small { display: none; }
    }
    @container (max-width: 360px) {
      .day-rain { display: none; }
      .day-temp { display: grid; }
    }
    /* Mit Mindestschrift 12 px passen 7 Tage erst ab ca. 460 px Kastenbreite nebeneinander –
       darunter (Handy, Seitenspalte am PC) zwei Reihen (4 + 3) statt abgeschnittener Werte (#505) */
    @container (max-width: 460px) {
      .days { grid-template-columns: repeat(4, minmax(0, 1fr)); row-gap: 6px; }
    }
    /* Dunklerer Ton auf den farbigen Tageskästchen: ≥ 5,7 : 1 statt 3,96 : 1 (Lighthouse) */
    .day-rain small { display: block; color: var(--ink-600, #5B5440); }
    .day-wind { color: var(--ink-600, #5B5440); }
    .note { margin: 0; font-size: 12px; color: var(--ink-500, #756C53); }
  `]
})
export class AreaWeatherComponent implements OnChanges {
  private weather = inject(WeatherService);

  /** Gebiet, dessen Wetter gezeigt wird. */
  @Input({ required: true }) areaId!: number;

  forecast: WeatherForecast | null = null;

  ngOnChanges(): void {
    this.forecast = null;
    this.weather.getForArea(this.areaId).subscribe(w => this.forecast = w);
  }

  icon = weatherIcon;
  risk = (d: DailyWeather) => rainRisk(d);
  /** Für Screenreader – die Farbe allein reicht nicht. */
  readonly riskText = RISK_TEXT;
  label = (date: string) => dayLabel(date);
}
