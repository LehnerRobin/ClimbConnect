import { ascentText, formatAscentDate } from './ascents';

describe('Begehungen-Texte (#325)', () => {
  it('formatiert das Datum österreichisch', () => {
    expect(formatAscentDate('2026-11-03')).toBe('03.11.2026');
    expect(formatAscentDate('gestern')).toBe('gestern');
  });

  it('beschreibt Anzahl und letzte Begehung', () => {
    expect(ascentText(12, '2026-11-03')).toBe('12× geklettert · zuletzt am 03.11.2026');
    expect(ascentText(0, null)).toBe('Noch keine Begehung eingetragen');
    expect(ascentText(undefined, undefined)).toBe('Noch keine Begehung eingetragen');
  });
});
