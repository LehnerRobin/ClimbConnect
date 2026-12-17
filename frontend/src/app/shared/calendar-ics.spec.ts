import { buildIcs, icsEscape, icsFold } from './calendar-ics';

describe('calendar-ics (#353)', () => {
  const now = new Date('2026-12-04T10:00:00Z');

  it('baut einen gültigen Termin mit UTC-Zeiten und 3 Stunden Dauer', () => {
    const ics = buildIcs({
      uid: 'appointment-7@climbconnect',
      title: 'Dörnbach nach der Schule',
      start: '2026-12-20T08:30:00Z',
      location: 'Steinbruch Dörnbach, Wilhering',
      description: 'Helm mitnehmen',
      url: 'https://climbconnect.duckdns.org/appointments/7'
    }, now);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBeTrue();
    expect(ics).toContain('DTSTART:20261220T083000Z\r\n');
    expect(ics).toContain('DTEND:20261220T113000Z\r\n');
    expect(ics).toContain('DTSTAMP:20261204T100000Z\r\n');
    expect(ics).toContain('SUMMARY:Dörnbach nach der Schule\r\n');
    expect(ics).toContain('LOCATION:Steinbruch Dörnbach\\, Wilhering\r\n');
    expect(ics).toContain('URL:https://climbconnect.duckdns.org/appointments/7\r\n');
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBeTrue();
  });

  it('rechnet Ortszeit-Angaben mit Zeitzone korrekt in UTC um', () => {
    const ics = buildIcs({ uid: 'x', title: 't', start: '2026-07-01T10:00:00+02:00' }, now);
    expect(ics).toContain('DTSTART:20260701T080000Z');
    expect(ics).not.toContain('LOCATION');
    expect(ics).not.toContain('DESCRIPTION');
  });

  it('maskiert Sonderzeichen', () => {
    expect(icsEscape('a;b,c\\d\ne')).toBe('a\\;b\\,c\\\\d\\ne');
  });

  it('bricht lange Zeilen nach höchstens 75 Bytes um, ohne Umlaute zu zerschneiden', () => {
    const folded = icsFold('DESCRIPTION:' + 'ä'.repeat(100));
    const enc = new TextEncoder();
    for (const line of folded.split('\r\n')) {
      expect(enc.encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(folded.split('\r\n').map((l, i) => i === 0 ? l : l.slice(1)).join('')).toBe('DESCRIPTION:' + 'ä'.repeat(100));
  });
});

/** Einheitlicher Begriff „Session“ (#499, OpenSpec begriff-session). */
describe('calendar-ics – Begriff „Session“ (#499)', () => {
  it('verwendet im Kalender-Eintrag „Session“ und nicht „Termin“', () => {
    const ics = buildIcs({ uid: 'appointment-1@climbconnect', title: 'Abendsession', start: '2026-12-20T17:00:00Z' }, new Date('2026-12-17T10:00:00Z'));
    expect(ics).toContain('PRODID:-//ClimbConnect//Sessions//DE');
    expect(ics).not.toMatch(/termin/i);
  });
});
