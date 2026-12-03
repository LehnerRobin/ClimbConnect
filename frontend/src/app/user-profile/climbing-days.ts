/**
 * Grad-Entwicklung pro Klettertag (#253): Umrechnung der Backend-Daten in Diagramm-Werte.
 * Eigene Datei ohne Angular/Chart.js, damit die Logik einfach getestet werden kann.
 */
import { Grade, gradeInScale } from '../../services/grade.service';

/** Ein Klettertag aus GET /api/users/{id}/stats (climbingDays). */
export interface ClimbingDay {
  /** Datum „yyyy-MM-dd“. */
  date: string;
  /** Anzahl verschiedener Routen an diesem Tag (Projekte zählen nicht). */
  routes: number;
  /** Durchschnittlicher Rang in der Grad-Tabelle (Kommazahl, höher = schwerer). */
  averageRank: number;
  /** Nächstliegender Grad zum Durchschnitt, in der Skala des Users. */
  averageGrade: string;
  peakRank: number;
  peakGrade: string;
  peakRouteId: number;
  peakRouteName: string;
}

/** Was das Diagramm zeigt: Durchschnitt (Standard) oder höchster Grad des Tages. */
export type DayMode = 'average' | 'peak';

/** Fertige Werte für ein Liniendiagramm. */
export interface DayChart {
  labels: string[];
  values: number[];
  /** Tooltip-Zeilen pro Punkt. */
  tooltips: string[][];
  /** Kleinster und größter Rang für die Y-Achse (mit etwas Rand). */
  min: number;
  max: number;
}

/** „2026-05-01“ → „01.05.26“ (kurz, passt unter die X-Achse). */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y.slice(2)}`;
}

/**
 * Baut die Diagrammwerte für den gewählten Modus. Im Durchschnitt-Modus ist die Höhe die
 * Kommazahl, damit kleine Fortschritte sichtbar werden; der Tooltip nennt den nächstliegenden Grad.
 */
export function dayChart(days: ClimbingDay[], mode: DayMode): DayChart {
  const values = days.map(d => mode === 'peak' ? d.peakRank : d.averageRank);
  const tooltips = days.map(d => {
    const count = d.routes === 1 ? '1 Route' : `${d.routes} Routen`;
    return mode === 'peak'
      ? [`Peak: ${d.peakGrade}`, d.peakRouteName, count]
      : [`Ø ${d.averageGrade}`, count];
  });
  const min = values.length ? Math.floor(Math.min(...values)) - 1 : 0;
  const max = values.length ? Math.ceil(Math.max(...values)) + 1 : 1;
  return { labels: days.map(d => shortDate(d.date)), values, tooltips, min: Math.max(0, min), max };
}

/**
 * Beschriftung der Y-Achse: der Grad an diesem Rang in der Skala des Users.
 * Zwischenwerte (keine ganze Zahl) und unbekannte Ränge bleiben leer.
 */
export function rankLabel(rank: number, grades: Grade[], scale: string): string {
  if (!Number.isInteger(rank)) return '';
  const grade = grades[rank];
  return grade ? gradeInScale(grade, scale) : '';
}

/** Route, die beim Klick auf einen Punkt geöffnet wird – nur im Peak-Modus. */
export function routeForPoint(days: ClimbingDay[], mode: DayMode, index: number): number | null {
  return mode === 'peak' ? days[index]?.peakRouteId ?? null : null;
}
