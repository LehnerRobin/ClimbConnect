/** Ein Zeitraum mit Sonne auf der Wand (österreichische Zeit), z. B. { from: "08:35", to: "17:35" }. */
export interface SunWindow {
  from: string;
  to: string;
}

/** Antwort von GET /api/sectors/{id}/sun (#323). */
export interface SectorSun {
  date: string;
  /** false: Sektor ohne Ausrichtung oder Gebiet ohne Koordinaten – dann nichts anzeigen. */
  available: boolean;
  orientation?: number;
  today: SunWindow[];
  summer: SunWindow[];
  winter: SunWindow[];
  approximate: boolean;
}

/** Himmelsrichtungen für Auswahl und Anzeige: Blickrichtung der Wand in Grad. */
export const COMPASS: { degrees: number; short: string; label: string }[] = [
  { degrees: 0,   short: 'N',  label: 'Nord' },
  { degrees: 45,  short: 'NO', label: 'Nordost' },
  { degrees: 90,  short: 'O',  label: 'Ost' },
  { degrees: 135, short: 'SO', label: 'Südost' },
  { degrees: 180, short: 'S',  label: 'Süd' },
  { degrees: 225, short: 'SW', label: 'Südwest' },
  { degrees: 270, short: 'W',  label: 'West' },
  { degrees: 315, short: 'NW', label: 'Nordwest' },
];

/** Nächste Himmelsrichtung zu einer Gradzahl, z. B. 200 → "Süd", 230 → "Südwest". */
export function compassLabel(degrees: number | null | undefined): string | null {
  if (degrees == null) return null;
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return COMPASS[index].label;
}

/** Zeiträume als Text: "08:35–17:35", mehrere mit „und“; ohne Zeitraum "keine Sonne". */
export function formatSunWindows(windows: SunWindow[]): string {
  return windows.length
    ? windows.map(w => `${w.from}–${w.to}`).join(' und ')
    : 'keine Sonne';
}

/** Prüft die Eingabe im Admin: leer = keine Ausrichtung, sonst ganze Zahl 0–359. Gibt einen Fehlertext zurück oder null. */
export function orientationError(value: number | null | undefined): string | null {
  if (value == null) return null;
  return Number.isInteger(value) && value >= 0 && value <= 359
    ? null
    : 'Ausrichtung bitte als ganze Gradzahl von 0 bis 359 angeben (0 = Nord, 90 = Ost, 180 = Süd, 270 = West).';
}
