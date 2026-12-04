import { Area } from '../../services/areas.service';

/** Zustand einer Gebietssperre (#350) an einem Tag. */
export type ClosureState = 'closed' | 'upcoming' | null;

/**
 * Gesperrt (heute), demnächst gesperrt (Beginn in der Zukunft) oder keine Sperre.
 * Tage als "YYYY-MM-DD" (österreichische Zeit) – Textvergleich reicht bei diesem Format.
 */
export function closureState(area: Area, todayKey: string): ClosureState {
  if (!area.closureReason?.trim()) return null;
  if (area.closedUntil && area.closedUntil < todayKey) return null;
  if (area.closedFrom && area.closedFrom > todayKey) return 'upcoming';
  return 'closed';
}

/** "31.07.2026" aus "2026-07-31". */
export function formatDay(key: string): string {
  const [y, m, d] = key.split('-');
  return `${d}.${m}.${y}`;
}

/** Text fürs Banner, z. B. "Gesperrt bis 31.07.2026 – Vogelschutz (Felsenschwalben)". */
export function closureText(area: Area, todayKey: string): string {
  const state = closureState(area, todayKey);
  const reason = area.closureReason?.trim() ?? '';
  if (state === 'upcoming') {
    const until = area.closedUntil ? ` bis ${formatDay(area.closedUntil)}` : '';
    return `Gesperrt ab ${formatDay(area.closedFrom!)}${until} – ${reason}`;
  }
  if (state === 'closed') {
    return area.closedUntil
      ? `Gesperrt bis ${formatDay(area.closedUntil)} – ${reason}`
      : `Gesperrt bis auf Weiteres – ${reason}`;
  }
  return '';
}
