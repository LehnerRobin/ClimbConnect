import { compassLabel, formatSunWindows, orientationError } from './sun';

/** Sonne oder Schatten (#323): Anzeige-Hilfen. */
describe('sun', () => {
  it('Himmelsrichtung zur Gradzahl', () => {
    expect(compassLabel(180)).toBe('Süd');
    expect(compassLabel(200)).toBe('Süd');
    expect(compassLabel(230)).toBe('Südwest');
    expect(compassLabel(350)).toBe('Nord');
    expect(compassLabel(null)).toBeNull();
  });

  it('Zeiträume als Text', () => {
    expect(formatSunWindows([{ from: '08:35', to: '17:35' }])).toBe('08:35–17:35');
    expect(formatSunWindows([{ from: '05:10', to: '08:35' }, { from: '17:35', to: '21:00' }]))
      .toBe('05:10–08:35 und 17:35–21:00');
    expect(formatSunWindows([])).toBe('keine Sonne');
  });

  it('prüft die Ausrichtung im Admin', () => {
    expect(orientationError(null)).toBeNull();
    expect(orientationError(0)).toBeNull();
    expect(orientationError(359)).toBeNull();
    expect(orientationError(360)).toContain('0 bis 359');
    expect(orientationError(12.5)).toContain('ganze');
  });
});
