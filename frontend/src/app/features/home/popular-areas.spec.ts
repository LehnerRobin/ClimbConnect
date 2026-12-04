import { Area } from '../../../services/areas.service';
import { popularAreas } from './popular-areas';

describe('Beliebte Klettergebiete', () => {
  const area = (name: string, extra: Partial<Area> = {}): Area => ({ id: name.length, name, ...extra }) as Area;

  it('Dörnbach vorerst zuerst, dann jetzt dort, heute, insgesamt aktiv', () => {
    const list = [
      area('Ruhig'),
      area('Aktiv', { ascentCount: 5, pastVisitors: 4 }),
      area('Heute', { todayVisitors: 2 }),
      area('Jetzt', { nowVisitors: 1 }),
      area('Steinbruch Dörnbach')
    ];
    expect(popularAreas(list, 5).map(a => a.name)).toEqual(['Steinbruch Dörnbach', 'Jetzt', 'Heute', 'Aktiv', 'Ruhig']);
  });

  it('zeigt höchstens 3 und lässt sich ohne Hervorhebung nutzen', () => {
    const list = [area('A', { ascentCount: 1 }), area('B', { ascentCount: 3 }), area('C'), area('D', { pastVisitors: 2 })];
    expect(popularAreas(list).length).toBe(3);
    expect(popularAreas(list, 3, '').map(a => a.name)).toEqual(['B', 'D', 'A']);
  });
});
