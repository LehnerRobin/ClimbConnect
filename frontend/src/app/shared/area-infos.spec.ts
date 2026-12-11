import { areaInfoRows, developedByText } from './area-infos';

/** Gebietsinfos (#349). */
describe('areaInfoRows', () => {
  it('zeigt nur ausgefüllte Infos in fester Reihenfolge', () => {
    const rows = areaInfoRows({ id: 1, name: 'X', rock: 'Kalk', parking: 'Parkplatz', approach: '  ' });
    expect(rows.map(r => r.label)).toEqual(['Parken', 'Fels']);
    expect(rows[1].value).toBe('Kalk');
  });

  it('liefert eine leere Liste ohne Infos', () => {
    expect(areaInfoRows({ id: 1, name: 'X' })).toEqual([]);
  });
});

/** Dank-Zeile für die Erschließer (#318). */
describe('developedByText', () => {
  it('nennt die Erschließer mit Dank', () => {
    expect(developedByText({ developedBy: '  Alpenverein Linz ' })).toBe('Erschlossen von: Alpenverein Linz – danke!');
  });

  it('ohne Eintrag keine Zeile', () => {
    expect(developedByText({ developedBy: null })).toBeNull();
    expect(developedByText({ developedBy: '   ' })).toBeNull();
    expect(developedByText({})).toBeNull();
  });
});
