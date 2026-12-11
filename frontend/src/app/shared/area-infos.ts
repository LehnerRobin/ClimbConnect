import { Area } from '../../services/areas.service';

/** Eine Zeile der Gebietsinfos (#349). */
export interface AreaInfoRow {
  icon: string;
  label: string;
  value: string;
}

/** Felder in Anzeigereihenfolge: so plant man einen Klettertag (hinkommen → parken → zusteigen …). */
const FIELDS: { key: keyof Pick<Area, 'parking' | 'approach' | 'orientation' | 'rock'>; icon: string; label: string }[] = [
  { key: 'parking',     icon: '🅿️', label: 'Parken' },
  { key: 'approach',    icon: '🥾', label: 'Zustieg' },
  { key: 'orientation', icon: '🧭', label: 'Ausrichtung' },
  { key: 'rock',        icon: '🪨', label: 'Fels' },
];

/** Nur die ausgefüllten Gebietsinfos – leere Felder werden nicht angezeigt. */
export function areaInfoRows(area: Area): AreaInfoRow[] {
  return FIELDS
    .map(f => ({ icon: f.icon, label: f.label, value: (area[f.key] ?? '').trim() }))
    .filter(row => row.value.length > 0);
}

/**
 * Dank-Zeile für die Erschließer (#318), z. B. „Erschlossen von: Alpenverein Linz – danke!“.
 * Null, wenn nichts eingetragen ist – dann zeigt die Gebietsseite keine Zeile.
 */
export function developedByText(area: Pick<Area, 'developedBy'>): string | null {
  const who = (area.developedBy ?? '').trim();
  return who ? `Erschlossen von: ${who} – danke!` : null;
}
