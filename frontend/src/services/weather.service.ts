import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../environments/environment';

/** Aktuelles Wetter (#348). */
export interface CurrentWeather {
  time: string;
  temperature: number;
  weatherCode: number;
  description: string;
  windSpeed: number;
  precipitation: number;
}

/** Vorhersage für einen Tag (#348). */
export interface DailyWeather {
  date: string;
  weatherCode: number;
  description: string;
  tempMax: number;
  tempMin: number;
  precipitationSum: number;
  precipitationProbability: number | null;
  windSpeedMax: number;
}

/** Antwort von GET /api/areas/{id}/weather. */
export interface WeatherForecast {
  current: CurrentWeather;
  days: DailyWeather[];
  fetchedAtUtc: string;
}

/** Lädt das Wetter eines Gebiets (vom eigenen Backend, das Open-Meteo fragt). */
@Injectable({ providedIn: 'root' })
export class WeatherService {
  private http = inject(HttpClient);

  /** null, wenn das Gebiet keine Koordinaten hat oder das Wetter gerade nicht verfügbar ist. */
  getForArea(areaId: number): Observable<WeatherForecast | null> {
    return this.http.get<WeatherForecast | null>(`${environment.apiUrl}/api/areas/${areaId}/weather`).pipe(
      map(w => w ?? null),
      catchError(() => of(null))
    );
  }
}

/** Symbol zum WMO-Wettercode. */
export function weatherIcon(code: number): string {
  if (code === 0) return '☀️';
  if (code === 1) return '🌤️';
  if (code === 2) return '⛅';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 67) return '🌧️';
  if (code >= 71 && code <= 77) return '❄️';
  if (code === 80 || code === 81 || code === 82) return '🌦️';
  if (code === 85 || code === 86) return '🌨️';
  if (code >= 95) return '⛈️';
  return '🌡️';
}

/** Regenrisiko eines Tages (#362): grün, orange oder rot markiert. */
export type RainRisk = 'dry' | 'maybe' | 'rain';

/**
 * Rot = Regentag: Regenwahrscheinlichkeit über 60 %, mindestens 2 mm oder Gewitter.
 * Grün = trocken (siehe isDryDay). Alles dazwischen ist orange – etwas höhere
 * Regenwahrscheinlichkeit, ein wenig Regen oder starker Wind.
 */
export function rainRisk(day: DailyWeather): RainRisk {
  if ((day.precipitationProbability ?? 0) > 60 || day.precipitationSum >= 2 || day.weatherCode >= 95) return 'rain';
  return isDryDay(day) ? 'dry' : 'maybe';
}

/**
 * Guter Klettertag? Wenig Regen erwartet (höchstens 30 % und unter 1 mm), kein Gewitter
 * und nicht zu windig. Nur ein Hinweis – der Fels kann trotzdem noch nass sein.
 */
export function isDryDay(day: DailyWeather): boolean {
  return (day.precipitationProbability ?? 0) <= 30 && day.precipitationSum < 1
      && day.weatherCode < 95 && day.windSpeedMax < 40;
}

/** "Heute", "Morgen" oder kurzer Wochentag ("Sa") für "yyyy-MM-dd". */
export function dayLabel(date: string, today: Date = new Date()): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((day.getTime() - start.getTime()) / 86_400_000);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Morgen';
  return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][day.getDay()];
}
