/** Daten für einen Kalendereintrag (#353). */
export interface IcsEvent {
  /** Eindeutig und gleichbleibend – so ersetzt ein erneuter Import den alten Eintrag statt ihn zu verdoppeln. */
  uid: string;
  title: string;
  /** Startzeit als ISO-Text vom Backend (UTC, z. B. "2026-12-20T08:00:00Z"). */
  start: string;
  /** Dauer in Stunden – Termine haben kein Ende, daher ein üblicher Klettertag-Halbtag. */
  durationHours?: number;
  location?: string | null;
  description?: string | null;
  url?: string | null;
}

/** Standarddauer, weil Termine nur eine Startzeit haben. */
export const DEFAULT_DURATION_HOURS = 3;

/** Zeit im iCalendar-Format in UTC: 20261220T080000Z. */
export function icsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Sonderzeichen nach RFC 5545 maskieren (Backslash, Komma, Strichpunkt, Zeilenumbruch). */
export function icsEscape(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Lange Zeilen umbrechen: höchstens 75 Bytes pro Zeile, Folgezeilen beginnen mit einem
 * Leerzeichen (RFC 5545). Gezählt wird in UTF-8-Bytes, damit Umlaute nicht zerschnitten werden.
 */
export function icsFold(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74;   // Folgezeilen haben das Leerzeichen vorne
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

/**
 * Baut eine .ics-Datei mit einem Termin (#353). Alle Zeiten in UTC – jede Kalender-App
 * rechnet sie selbst in die Ortszeit um.
 * @param now Zeitstempel der Erstellung (für Tests übergebbar)
 */
export function buildIcs(event: IcsEvent, now: Date = new Date()): string {
  const start = new Date(event.start);
  const end = new Date(start.getTime() + (event.durationHours ?? DEFAULT_DURATION_HOURS) * 3_600_000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ClimbConnect//Sessions//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEscape(event.title)}`
  ];
  if (event.location) lines.push(`LOCATION:${icsEscape(event.location)}`);
  const description = [event.description, event.url].filter(Boolean).join('\n\n');
  if (description) lines.push(`DESCRIPTION:${icsEscape(description)}`);
  if (event.url) lines.push(`URL:${event.url}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

/** Lädt die .ics-Datei im Browser herunter; Kalender-Apps öffnen sie direkt. */
export function downloadIcs(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
