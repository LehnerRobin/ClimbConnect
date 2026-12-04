import { AreaWeatherSummary, RainRisk, rainRisk } from '../../../services/weather.service';

/**
 * Reine Hilfsfunktionen für die Gebietskarte (#380) – ohne Leaflet, damit sie testbar sind.
 */

/** Ein Punkt auf der Karte. */
export interface MapPoint {
  id: number;
  lat: number;
  lon: number;
}

/** Seitlicher Abstand (in Bildschirm-Pixeln) zwischen Pins mit gleichen Koordinaten. */
export const SPREAD_PX = 30;

/**
 * Gebiete mit exakt denselben Koordinaten (z. B. gemeinsamer Parkplatz von Riesenbergerwand und
 * Sonnleitnerwand) würden auf der Karte genau übereinander liegen. Für solche Gruppen liefert die
 * Funktion eine seitliche Verschiebung in Pixeln, damit die Pins bei jedem Zoom nebeneinander stehen;
 * die Koordinate selbst bleibt richtig. Einzelne Punkte bekommen 0.
 */
export function overlapOffsets(points: MapPoint[], spread = SPREAD_PX): Map<number, number> {
  const groups = new Map<string, MapPoint[]>();
  for (const p of points) {
    const key = `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const out = new Map<number, number>();
  for (const group of groups.values()) {
    // Nach Id sortiert, damit jedes Gebiet bei jedem Laden am selben Platz steht
    [...group].sort((a, b) => a.id - b.id).forEach((p, i, all) => out.set(p.id, (i - (all.length - 1) / 2) * spread));
  }
  return out;
}

/** Farben der Wetter-Ampel – dieselben wie im Wetter-Kasten des Gebiets. */
export const RISK_COLOR: Record<RainRisk, string> = {
  dry: '#3E6B49',
  maybe: '#D98A1E',
  rain: '#B3261E'
};

/** Wie ein Pin aussieht. */
export interface PinLook {
  /** Farbe des Pins selbst */
  body: string;
  /** Farbe des Punkts in der Mitte (Wetter) */
  dot: string;
  /** Gesperrt: grauer Pin mit Kreuz */
  closed: boolean;
  favorite: boolean;
}

/**
 * Aussehen eines Pins: Gesperrt schlägt alles (grau mit Kreuz), Favoriten sind orange,
 * der Punkt in der Mitte zeigt das Wetter – ohne Vorhersage bleibt er hell.
 */
export function pinLook(risk: RainRisk | null | undefined, closed: boolean, favorite: boolean): PinLook {
  if (closed) return { body: '#8A8578', dot: '#F6F2EA', closed: true, favorite };
  return {
    body: favorite ? '#E9A04B' : '#1C1A16',
    dot: risk ? RISK_COLOR[risk] : '#F6F2EA',
    closed: false,
    favorite
  };
}

/** SVG-Code des Pins. Enthält nur feste Farben aus pinLook – keine Nutzerdaten. */
export function pinSvg(look: PinLook): string {
  const size = look.favorite ? 'width="30" height="39"' : 'width="26" height="34"';
  const stroke = look.favorite || look.closed ? ' stroke="#1C1A16" stroke-width="1.5"' : '';
  const centre = look.closed
    ? '<path d="M9.5 9.5l7 7M16.5 9.5l-7 7" stroke="#F6F2EA" stroke-width="2.4" stroke-linecap="round"/>'
    : `<circle cx="13" cy="13" r="5.5" fill="${look.dot}" stroke="#F6F2EA" stroke-width="1.6"/>`;
  return `<svg ${size} viewBox="0 0 26 34" aria-hidden="true">`
    + `<path d="M13 33s11-11 11-20A11 11 0 0 0 2 13c0 9 11 20 11 20Z" fill="${look.body}"${stroke}/>`
    + centre + '</svg>';
}

/** Ab dieser Zoomstufe stehen alle Namen dauerhaft auf der Karte (#385). */
export const LABEL_ZOOM = 11;

/**
 * Alle Namen dauerhaft zeigen? Nur bei wenigen Pins oder genug Zoom – sonst überlappen die
 * Schilder (live mit 25 Gebieten unlesbar). Sonst erscheint der Name beim Drüberfahren/Antippen.
 */
export function showAllLabels(zoom: number, pinCount: number): boolean {
  return pinCount <= 8 || zoom >= LABEL_ZOOM;
}

/** Wetter-Ampel pro Gebiets-Id für einen Tag (0 = heute) aus der Sammel-Abfrage (#380). */
export function weatherByArea(list: AreaWeatherSummary[] | null | undefined, dayIndex: number): Record<number, RainRisk> {
  const out: Record<number, RainRisk> = {};
  for (const w of list ?? []) {
    const day = w.days[dayIndex];
    if (day) out[w.areaId] = rainRisk(day);
  }
  return out;
}

/** Wie viele Gebiete an diesem Tag voraussichtlich trocken sind. */
export function dryAreaCount(weather: Record<number, RainRisk>): number {
  return Object.values(weather).filter(r => r === 'dry').length;
}
