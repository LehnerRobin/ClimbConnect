import { areaInfoRows } from './area-infos';

/** Gebietsinfos (#349). */
describe('areaInfoRows', () => {
  it('zeigt nur ausgefüllte Infos in fester Reihenfolge', () => {
    const rows = areaInfoRows({ id: 1, name: 'X', rock: 'Kalk', parking: 'Parkplatz', approach: '  ', bestSeason: null });
    expect(rows.map(r => r.label)).toEqual(['Parken', 'Fels']);
    expect(rows[1].value).toBe('Kalk');
  });

  it('liefert eine leere Liste ohne Infos', () => {
    expect(areaInfoRows({ id: 1, name: 'X' })).toEqual([]);
  });
});
