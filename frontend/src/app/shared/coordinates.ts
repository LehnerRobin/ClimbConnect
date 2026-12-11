/**
 * Koordinaten aus der Zwischenablage übernehmen (#467): Google Maps kopiert per Rechtsklick
 * „47.8634, 13.8392“. Reine Funktionen, damit sie ohne Komponente testbar sind.
 */

export interface LatLon {
  lat: number;
  lon: number;
}

/**
 * Liest „Breite, Länge“ aus einem Text. Erlaubt sind:
 * - Punkt als Dezimalzeichen, getrennt durch Komma, Strichpunkt oder Leerzeichen: „47.8634, 13.8392“
 * - Komma als Dezimalzeichen nur mit Strichpunkt als Trenner: „47,8634; 13,8392“
 * Gibt null zurück, wenn kein gültiges Paar erkannt wird.
 */
export function parseCoordinates(text: string): LatLon | null {
  const t = text.trim();
  if (!t) return null;

  let parts: string[];
  if (t.includes(';')) {
    parts = t.split(';').map(p => p.trim().replace(',', '.'));
  } else {
    parts = t.split(/[\s,]+/).filter(p => p.length > 0);
  }
  if (parts.length !== 2) return null;

  const [lat, lon] = parts.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon };
}

/**
 * Grobe Prüfung „liegt in Österreich (mit etwas Rand)?“. Nur für einen Warnhinweis –
 * Gebiete an der Grenze (z. B. Steinwandklamm) sollen trotzdem speicherbar bleiben.
 */
export function isRoughlyInAustria(lat: number, lon: number): boolean {
  return lat >= 46.3 && lat <= 49.1 && lon >= 9.5 && lon <= 17.2;
}

/** Link zur Kontrolle auf OpenStreetMap. */
export function mapLink(lat: number, lon: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;
}
