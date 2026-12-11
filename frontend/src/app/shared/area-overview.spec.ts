import { AreaOverviewItem, countsText, filterOverview, missingLabel } from './area-overview';

describe('Admin-Gebietsübersicht (#463)', () => {
  const items: AreaOverviewItem[] = [
    { id: 1, name: 'Sandwand', location: 'Kirchdorf', sectorCount: 3, routeCount: 24, missing: [] },
    { id: 2, name: 'Steinwandklamm', location: 'Gaming', sectorCount: 0, routeCount: 0, missing: ['coordinates', 'sectors'] },
    { id: 3, name: 'Dürnsteiner Wand', location: 'Dürnstein, OÖ', sectorCount: 1, routeCount: 1, missing: ['image'] }
  ];

  it('sucht in Name und Ort, ohne auf Groß-/Kleinschreibung zu achten', () => {
    expect(filterOverview(items, 'SAND', false).map(a => a.id)).toEqual([1]);
    expect(filterOverview(items, 'gaming', false).map(a => a.id)).toEqual([2]);
    expect(filterOverview(items, '  ', false).length).toBe(3);
  });

  it('zeigt mit „nur unvollständige“ nur Gebiete mit fehlenden Infos', () => {
    expect(filterOverview(items, '', true).map(a => a.id)).toEqual([2, 3]);
  });

  it('beschriftet Zähler und fehlende Infos verständlich', () => {
    expect(countsText(items[0])).toBe('3 Sektoren · 24 Routen');
    expect(countsText(items[2])).toBe('1 Sektor · 1 Route');
    expect(missingLabel('coordinates')).toBe('📍 kein Standort');
  });
});
