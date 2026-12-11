/**
 * Texte für Begehungen einer Route (#325, OpenSpec routen-begehungen) – reine Funktionen, damit testbar.
 */

/** "2026-11-03" → "03.11.2026"; unbekannte Formate bleiben unverändert. */
export function formatAscentDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : isoDate;
}

/** "12× geklettert · zuletzt am 03.11.2026" bzw. "Noch keine Begehung eingetragen". */
export function ascentText(count: number | null | undefined, lastDate: string | null | undefined): string {
  if (!count) return 'Noch keine Begehung eingetragen';
  return lastDate ? `${count}× geklettert · zuletzt am ${formatAscentDate(lastDate)}` : `${count}× geklettert`;
}
