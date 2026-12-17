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

/** Kurz-Vorhersage eines Gebiets aus GET /api/areas/weather (#380). */
export interface AreaWeatherSummary {
  areaId: number;
  days: DailyWeather[];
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

  /** Wetter aller Gebiete mit Koordinaten für die Karte (#380). Leere Liste bei einem Fehler. */
  getAllAreas(days = 3): Observable<AreaWeatherSummary[]> {
    return this.http.get<AreaWeatherSummary[]>(`${environment.apiUrl}/api/areas/weather?days=${days}`).pipe(
      catchError(() => of([] as AreaWeatherSummary[]))
    );
  }
}

/** Wetterart für das Symbol (#622) – gezeichnet von app-weather-icon statt als Emoji. */
export type WeatherKind = 'sonne' | 'heiter' | 'wolke' | 'nebel' | 'regen' | 'schauer' | 'schnee' | 'gewitter' | 'unbekannt';

/** Ordnet einen WMO-Wettercode (Open-Meteo) einer Wetterart zu. */
export function weatherIcon(code: number): WeatherKind {
  if (code === 0) return 'sonne';
  if (code === 1 || code === 2) return 'heiter';
  if (code === 3) return 'wolke';
  if (code === 45 || code === 48) return 'nebel';
  if (code >= 51 && code <= 67) return 'regen';
  if (code >= 71 && code <= 77) return 'schnee';
  if (code === 80 || code === 81 || code === 82) return 'schauer';
  if (code === 85 || code === 86) return 'schnee';
  if (code >= 95) return 'gewitter';
  return 'unbekannt';
}

/** Regenrisiko eines Tages (#362): grün, orange oder rot markiert. */
export type RainRisk = 'dry' | 'maybe' | 'rain';

/** Texte zur Ampel – überall gleich (#362, #380). */
export const RISK_TEXT: Record<RainRisk, string> = {
  dry: 'voraussichtlich trocken',
  maybe: 'Regen oder Frost möglich',
  rain: 'Regentag / Eis'
};

/** Wettercodes mit Niederschlag: Niesel, Regen, Schnee, Schauer (WMO 51–86). */
function isPrecipitationCode(code: number): boolean {
  return code >= 51 && code <= 86;
}

/** Gefrierender Niesel oder Regen (WMO 56, 57, 66, 67) – der Fels wird zur Eisplatte. */
function isFreezingCode(code: number): boolean {
  return code === 56 || code === 57 || code === 66 || code === 67;
}

/** Ab dieser Höchsttemperatur (°C) und darunter kann der Fels vereist sein. */
export const FROST_MAX_TEMP = 2;

/**
 * Rot = Regentag: Regenwahrscheinlichkeit über 60 %, mindestens 2 mm, Gewitter oder
 * gefrierender Regen. Grün = trocken (siehe isDryDay). Alles dazwischen ist orange –
 * etwas Regen oder Schnee, starker Wind oder Frost.
 */
export function rainRisk(day: DailyWeather): RainRisk {
  if ((day.precipitationProbability ?? 0) > 60 || day.precipitationSum >= 2
      || day.weatherCode >= 95 || isFreezingCode(day.weatherCode)) return 'rain';
  return isDryDay(day) ? 'dry' : 'maybe';
}

/**
 * Guter Klettertag? Wenig Regen erwartet (höchstens 30 % und unter 1 mm), kein Niederschlag
 * laut Wettercode (auch kein Schnee), kein Gewitter, nicht zu windig und kein Frost.
 * Nur ein Hinweis – der Fels kann trotzdem noch nass sein.
 */
export function isDryDay(day: DailyWeather): boolean {
  return (day.precipitationProbability ?? 0) <= 30 && day.precipitationSum < 1
      && day.weatherCode < 95 && !isPrecipitationCode(day.weatherCode)
      && day.windSpeedMax < 40 && day.tempMax > FROST_MAX_TEMP;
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
