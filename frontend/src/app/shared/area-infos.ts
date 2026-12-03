import { Area } from '../../services/areas.service';

/** Eine Zeile der Gebietsinfos (#349). */
export interface AreaInfoRow {
  icon: string;
  label: string;
  value: string;
}

/** Felder in Anzeigereihenfolge: so plant man einen Klettertag (hinkommen → parken → zusteigen …). */
const FIELDS: { key: keyof Pick<Area, 'parking' | 'approach' | 'orientation' | 'rock' | 'bestSeason'>; icon: string; label: string }[] = [
  { key: 'parking',     icon: '🅿️', label: 'Parken' },
  { key: 'approach',    icon: '🥾', label: 'Zustieg' },
  { key: 'orientation', icon: '🧭', label: 'Ausrichtung' },
  { key: 'rock',        icon: '🪨', label: 'Fels' },
  { key: 'bestSeason',  icon: '📅', label: 'Beste Jahreszeit' },
];

/** Nur die ausgefüllten Gebietsinfos – leere Felder werden nicht angezeigt. */
export function areaInfoRows(area: Area): AreaInfoRow[] {
  return FIELDS
    .map(f => ({ icon: f.icon, label: f.label, value: (area[f.key] ?? '').trim() }))
    .filter(row => row.value.length > 0);
}
