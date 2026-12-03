/**
 * Geometrie für Topos (#307, #308): Punkte sind relativ zum Bild (0–1), der erste Punkt ist
 * der Einstieg, der letzte der Umlenker. Gleiche Regeln wie tools/topo/topo_common.py, damit
 * Vorschau, Editor und Anzeige dieselbe Linie zeigen.
 */
import { Grade, gradeInScale } from '../../services/grade.service';

/** Ein Punkt relativ zum Bild: [x, y], beide 0–1. */
export type TopoPoint = [number, number];

/** Grenzen aus dem Backend (TopoLine.Validate). */
export const MIN_POINTS = 2;
export const MAX_POINTS = 100;

/**
 * Glättet eine Linie mit einem Catmull-Rom-Spline durch alle Punkte, damit sie wie ein
 * grober Strich aussieht statt wie ein Zickzack.
 * @param samples Zwischenpunkte pro Abschnitt
 */
export function smooth(points: TopoPoint[], samples = 12): TopoPoint[] {
  if (points.length < 3) return points.map(p => [p[0], p[1]] as TopoPoint);
  const pts = [points[0], ...points, points[points.length - 1]];
  const result: TopoPoint[] = [];
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    for (let s = 0; s < samples; s++) {
      const t = s / samples, t2 = t * t, t3 = t2 * t;
      const at = (k: 0 | 1) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t
        + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
        + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      result.push([at(0), at(1)]);
    }
  }
  result.push([points[points.length - 1][0], points[points.length - 1][1]]);
  return result;
}

/**
 * SVG-Pfad („M x y L …“) der geglätteten Linie für eine Zeichenfläche der Größe width × height.
 * Leer bei weniger als einem Punkt.
 */
export function linePath(points: TopoPoint[], width: number, height: number): string {
  if (points.length === 0) return '';
  return smooth(points)
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${(x * width).toFixed(1)} ${(y * height).toFixed(1)}`)
    .join(' ');
}

/** Linienfarbe nach Schwierigkeit (französische Skala): bis 5c grün, 6er orange, ab 7a rot. */
export function gradeColor(grade: string | null | undefined): string {
  if (!grade) return '#969696';
  const g = grade.trim().toLowerCase();
  if ('1234'.includes(g[0]) || g.startsWith('5')) return '#3FA05C';
  if (g.startsWith('6')) return '#E88C28';
  return '#CD372D';
}

/**
 * Linienfarbe für einen Grad in der Skala des Users (#307). Die Topo-Anzeige bekommt die Grade
 * schon umgerechnet (z. B. „VII+“ oder „5.11a“); hier wird über die Grad-Tabelle aus dem Backend
 * der französische Grad gesucht und damit gefärbt. So hat eine Route in jeder Skala dieselbe Farbe.
 * @param grade  Grad in der Skala des Users
 * @param scale  "french", "uiaa" oder "american"
 * @param grades Grad-Tabelle aus GET /api/grades
 */
export function lineColor(grade: string | null | undefined, scale: string, grades: Grade[]): string {
  if (!grade) return gradeColor(null);
  const match = grades.find(g => gradeInScale(g, scale) === grade);
  // Ohne Treffer (z. B. Tabelle noch nicht geladen): französisch direkt färben, sonst grau
  if (!match) return scale === 'french' ? gradeColor(grade) : gradeColor(null);
  return gradeColor(match.french);
}

/** Hält einen Wert im Bereich 0–1 und rundet auf 4 Stellen wie das Backend. */
export function clamp01(v: number): number {
  return Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000;
}

/**
 * Liest Punkte aus eingefügtem JSON, z. B. von der KI vorgezeichnet: entweder
 * [[x,y], …] oder ein Objekt mit "points". Gibt eine deutsche Fehlermeldung zurück,
 * wenn etwas nicht passt.
 */
export function parsePoints(text: string): { points?: TopoPoint[]; error?: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'Kein gültiges JSON.' };
  }
  if (data && typeof data === 'object' && !Array.isArray(data) && 'points' in data) {
    data = (data as { points: unknown }).points;
  }
  if (!Array.isArray(data)) return { error: 'Erwartet wird eine Liste [[x, y], …].' };
  if (data.length < MIN_POINTS || data.length > MAX_POINTS) {
    return { error: `Eine Linie braucht ${MIN_POINTS} bis ${MAX_POINTS} Punkte.` };
  }
  const points: TopoPoint[] = [];
  for (const p of data) {
    if (!Array.isArray(p) || p.length !== 2 || p.some(v => typeof v !== 'number' || v < 0 || v > 1)) {
      return { error: 'Jeder Punkt muss [x, y] mit Werten zwischen 0 und 1 sein.' };
    }
    points.push([p[0], p[1]]);
  }
  return { points };
}
