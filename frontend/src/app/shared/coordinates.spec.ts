import { isRoughlyInAustria, mapLink, parseCoordinates } from './coordinates';

describe('Koordinaten einfügen (#467)', () => {
  it('liest das Format von Google Maps', () => {
    expect(parseCoordinates('47.8634, 13.8392')).toEqual({ lat: 47.8634, lon: 13.8392 });
  });

  it('akzeptiert Leerzeichen und Komma als Dezimalzeichen mit Strichpunkt', () => {
    expect(parseCoordinates('  47.8634   13.8392 ')).toEqual({ lat: 47.8634, lon: 13.8392 });
    expect(parseCoordinates('47,8634; 13,8392')).toEqual({ lat: 47.8634, lon: 13.8392 });
  });

  it('lehnt Text und ungültige Werte ab', () => {
    expect(parseCoordinates('Sandwand')).toBeNull();
    expect(parseCoordinates('47.8')).toBeNull();
    expect(parseCoordinates('95, 13')).toBeNull();
    expect(parseCoordinates('')).toBeNull();
  });

  it('erkennt grob, ob ein Punkt in Österreich liegt', () => {
    expect(isRoughlyInAustria(47.8634, 13.8392)).toBeTrue();
    expect(isRoughlyInAustria(52.52, 13.40)).toBeFalse();   // Berlin
    expect(isRoughlyInAustria(13.8392, 47.8634)).toBeFalse(); // vertauscht
  });

  it('baut einen Kontroll-Link für die Karte', () => {
    expect(mapLink(47.86, 13.83)).toContain('mlat=47.86');
  });
});
