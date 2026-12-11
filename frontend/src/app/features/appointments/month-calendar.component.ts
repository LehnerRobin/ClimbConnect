import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CalendarDay, monthGrid } from '../../shared/vienna-date';
import { RainRisk, RISK_TEXT as SHARED_RISK_TEXT } from '../../../services/weather.service';

/** "3. Dezember 2026" – für den Vorlesetext. Einmal anlegen, Intl.DateTimeFormat ist teuer. */
const ariaDateFormatter = new Intl.DateTimeFormat('de-AT', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
});

/** Vorlesetext zum Regenrisiko (#352). */
const RISK_TEXT: Record<RainRisk, string> = SHARED_RISK_TEXT;

/** Zahlen für einen Kalendertag. */
export interface DayStats {
  people: number;
  appointments: number;
}

/**
 * Eigener Monatskalender (ohne Bibliothek).
 * Zeigt pro Tag "2 Sessions · 8 Leute", färbt Tage mit mehr Sessions stärker ein (#475)
 * und meldet Klicks auf einen Tag und das Blättern an die Seite zurück.
 * Die Komponente lädt selbst keine Daten.
 */
@Component({
  selector: 'app-month-calendar',
  standalone: true,
  templateUrl: './month-calendar.component.html',
  styleUrl: './month-calendar.component.css'
})
export class MonthCalendarComponent implements OnChanges {

  @Input({ required: true }) year!: number;
  /** Monat 0–11. */
  @Input({ required: true }) month!: number;
  /** Tages-Schlüssel "YYYY-MM-DD" → Zahlen. Tage ohne Eintrag bleiben leer. */
  @Input() stats: Record<string, DayStats> = {};
  @Input() todayKey = '';
  @Input() selectedKey: string | null = null;
  /**
   * Optional (#352): Regenrisiko je Tag ("YYYY-MM-DD"), nur für die Tage der Vorhersage.
   * Diese Tage bekommen einen grünen, orangen oder roten Rahmen.
   */
  @Input() weather: Record<string, RainRisk> = {};
  /** Schmale Variante für die Seitenspalte: nur Anzahl Sessions statt "2 Sessions · 8 Leute". */
  @Input() compact = false;

  @Output() previousMonth = new EventEmitter<void>();
  @Output() nextMonth     = new EventEmitter<void>();
  @Output() daySelected   = new EventEmitter<string>();

  readonly weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  days: CalendarDay[] = [];

  ngOnChanges(): void {
    this.days = monthGrid(this.year, this.month);
  }

  get monthLabel(): string {
    return new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(this.year, this.month, 1)));
  }

  statsFor(key: string): DayStats | null {
    return this.stats[key] ?? null;
  }

  /**
   * Farbstufe nach Anzahl Sessions (#475): 0 = keine, 1 = eine, 2 = zwei, 3 = drei oder mehr.
   * Früher nach Leuten – bei wenigen Nutzern sahen dann fast alle Tage gleich aus, und gesucht wird
   * meist eine Session zum Mitmachen. Die Legende unter dem Kalender erklärt die Stufen.
   */
  level(key: string): number {
    const s = this.stats[key];
    if (!s || s.appointments <= 0) return 0;
    return Math.min(s.appointments, 3);
  }

  /**
   * Vorlesetext für Screenreader, z. B. "14. November 2026: 2 Sessions, 8 Leute".
   * Das Datum kommt aus dem Tages-Schlüssel selbst – so haben auch die grauen
   * Rand-Tage aus Vor- und Folgemonat den richtigen Monat (#296).
   */
  ariaLabel(day: CalendarDay): string {
    const s = this.stats[day.key];
    const [y, m, d] = day.key.split('-').map(Number);
    const base = ariaDateFormatter.format(new Date(Date.UTC(y, m - 1, d)));
    const r = this.weather[day.key];
    const rain = r ? `, Wetter: ${RISK_TEXT[r]}` : '';
    if (!s) return `${base}: keine Sessions${rain}`;
    return `${base}${rain}: ${s.appointments} ${s.appointments === 1 ? 'Session' : 'Sessions'}, ${s.people} ${s.people === 1 ? 'Person' : 'Leute'}`;
  }

  /** Regenrisiko des Tages oder null, wenn es (noch) keine Vorhersage gibt. */
  risk(key: string): RainRisk | null {
    return this.weather[key] ?? null;
  }

  get hasWeather(): boolean {
    return Object.keys(this.weather).length > 0;
  }

  select(day: CalendarDay): void {
    this.daySelected.emit(day.key);
  }
}
