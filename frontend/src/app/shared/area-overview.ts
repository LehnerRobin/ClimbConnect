/**
 * Admin-Gebietsübersicht (#463): Zeile mit Zählern und fehlenden Infos, plus Such- und Filterlogik.
 * Bewusst als reine Funktionen, damit sie ohne Komponente getestet werden können.
 */

/** Eine Zeile aus GET /api/admin/areas/overview. */
export interface AreaOverviewItem {
  id: number;
  name: string;
  location?: string | null;
  sectorCount: number;
  routeCount: number;
  /** Schlüssel der fehlenden Infos: coordinates, sectors, approach, developedBy, image. */
  missing: string[];
}

/** Kurze, verständliche Texte für die Hinweis-Chips. */
export const MISSING_LABELS: Record<string, string> = {
  coordinates: '📍 kein Standort',
  sectors:     'keine Sektoren',
  approach:    'kein Zustieg',
  developedBy: 'kein Erschließer',
  image:       'kein Bild'
};

/** Text für einen fehlenden Eintrag; unbekannte Schlüssel werden unverändert gezeigt. */
export function missingLabel(key: string): string {
  return MISSING_LABELS[key] ?? key;
}

/**
 * Filtert die Übersicht: Suchtext in Name oder Ort (Groß-/Kleinschreibung egal) und
 * optional nur Gebiete, denen noch etwas fehlt.
 */
export function filterOverview(items: AreaOverviewItem[], search: string, onlyIncomplete: boolean): AreaOverviewItem[] {
  const term = search.trim().toLowerCase();
  return items.filter(a =>
    (!term || a.name.toLowerCase().includes(term) || (a.location ?? '').toLowerCase().includes(term)) &&
    (!onlyIncomplete || a.missing.length > 0));
}

/** „3 Sektoren · 24 Routen“ mit richtiger Einzahl. */
export function countsText(a: AreaOverviewItem): string {
  const sectors = a.sectorCount === 1 ? '1 Sektor' : `${a.sectorCount} Sektoren`;
  const routes  = a.routeCount === 1 ? '1 Route' : `${a.routeCount} Routen`;
  return `${sectors} · ${routes}`;
}
