import { Grade } from '../../services/grade.service';

/** Ein Punkt relativ zum Gebietsfoto: [x, y], beide 0–1. */
export type ExplorerPoint = [number, number];

/** Rechteck relativ zum Foto (0–1). */
export interface Box { x: number; y: number; w: number; h: number; }

/**
 * „Kamera“ des Gebiets-Explorers (#370): so wird die Bühne verschoben und vergrößert.
 * Ein Punkt p des Fotos landet bei tx + scale · p (alles relativ zur Rahmengröße).
 */
export interface Camera { scale: number; tx: number; ty: number; }

/** Ausgangsansicht: ganzes Foto, nicht vergrößert. */
export const NO_ZOOM: Camera = { scale: 1, tx: 0, ty: 0 };

/** Stärker als das wird nie gezoomt – sonst sieht man bei kleinen Fotos nur noch Pixel. */
export const MAX_ZOOM = 3.2;

/**
 * Automatische Fläche, wenn für einen Sektor keine eingezeichnet ist: Das Foto wird von links
 * nach rechts in gleich breite Streifen geteilt (Sektor 1 links). So funktioniert der Explorer
 * sofort, auch mit einem Platzhalterfoto.
 * @param index Position des Sektors (0 = ganz links)
 * @param count Anzahl Sektoren
 */
export function autoArea(index: number, count: number): ExplorerPoint[] {
  const w = 1 / Math.max(1, count);
  const left = index * w + w * 0.04;
  const right = (index + 1) * w - w * 0.04;
  return [[left, 0.18], [right, 0.18], [right, 0.92], [left, 0.92]];
}

/** Fläche eines Sektors: eingezeichnet (ab 3 Punkten) oder automatisch. */
export function sectorArea(overview: number[][] | null | undefined, index: number, count: number): ExplorerPoint[] {
  return overview && overview.length >= 3
    ? overview.map(p => [p[0], p[1]] as ExplorerPoint)
    : autoArea(index, count);
}

/** Kleinstes Rechteck um alle Punkte. */
export function boundingBox(points: ExplorerPoint[]): Box {
  const xs = points.map(p => p[0]);
  const ys = points.map(p => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Mittelpunkt eines Rechtecks. */
export function center(box: Box): ExplorerPoint {
  return [box.x + box.w / 2, box.y + box.h / 2];
}

/** Hält v zwischen min und max. */
function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * Kamera, die ein Rechteck möglichst groß in die Mitte holt (mit etwas Rand).
 * Der Ausschnitt wird so verschoben, dass nie über den Fotorand hinaus gezeigt wird.
 */
export function cameraFor(box: Box, maxZoom = MAX_ZOOM): Camera {
  const scale = clamp(Math.min(0.88 / Math.max(box.w, 0.01), 0.88 / Math.max(box.h, 0.01)), 1, maxZoom);
  const [cx, cy] = center(box);
  return {
    scale,
    tx: clamp(0.5 - scale * cx, 1 - scale, 0),
    ty: clamp(0.5 - scale * cy, 1 - scale, 0)
  };
}

/**
 * Kamera beim Drüberfahren: ganz leichter Zoom genau auf die Mitte des Sektors,
 * damit er „nach vorne kommt“, ohne dass sich das Bild sichtbar verschiebt.
 */
export function hoverCamera(box: Box, zoom = 1.045): Camera {
  const [cx, cy] = center(box);
  return { scale: zoom, tx: cx * (1 - zoom), ty: cy * (1 - zoom) };
}

/** Wo ein Fotopunkt nach der Kamera im Rahmen landet (0–1). */
export function project(point: ExplorerPoint, cam: Camera): ExplorerPoint {
  return [cam.tx + cam.scale * point[0], cam.ty + cam.scale * point[1]];
}

/** CSS-transform für die Bühne (transform-origin: 0 0). */
export function cameraTransform(cam: Camera): string {
  return `translate(${(cam.tx * 100).toFixed(3)}%, ${(cam.ty * 100).toFixed(3)}%) scale(${cam.scale.toFixed(4)})`;
}

/** SVG-Punkteliste für <polygon points="…">. */
export function polygonPoints(points: ExplorerPoint[]): string {
  return points.map(p => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join(' ');
}

/**
 * Gradbereich der Routen, z. B. "5a – 7b". Sortiert wird nach der Grad-Tabelle des Backends
 * (gleiche Reihenfolge in allen Skalen); unbekannte Grade zählen nicht.
 * @param grades Routengrade in der Skala des Benutzers
 * @param table  Grad-Tabelle (GET /api/grades)
 * @param scale  'french' | 'uiaa' | 'american'
 */
export function gradeRange(grades: (string | null | undefined)[], table: Grade[], scale: string): string | null {
  const key = (['french', 'uiaa', 'american'].includes(scale) ? scale : 'french') as keyof Grade;
  const ranks = grades
    .map(g => table.findIndex(t => t[key] === g))
    .filter(i => i >= 0)
    .sort((a, b) => a - b);
  if (ranks.length === 0) return null;
  const low = table[ranks[0]][key];
  const high = table[ranks[ranks.length - 1]][key];
  return low === high ? low : `${low} – ${high}`;
}
