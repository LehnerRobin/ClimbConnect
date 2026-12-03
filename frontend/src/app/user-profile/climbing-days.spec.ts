import { ClimbingDay, dayChart, rankLabel, routeForPoint, shortDate } from './climbing-days';
import { Grade } from '../../services/grade.service';

/** Grad-Entwicklung pro Klettertag (#253): Umrechnung für das Diagramm. */
describe('climbing-days', () => {
  const days: ClimbingDay[] = [
    { date: '2026-05-01', routes: 2, averageRank: 10.5, averageGrade: '6b', peakRank: 11, peakGrade: '6b', peakRouteId: 7, peakRouteName: 'Mittel' },
    { date: '2026-05-08', routes: 1, averageRank: 13, averageGrade: '6c', peakRank: 13, peakGrade: '6c', peakRouteId: 9, peakRouteName: 'Kante' }
  ];
  const grades: Grade[] = [
    { french: '5a', uiaa: 'V', american: '5.7' },
    { french: '5b', uiaa: 'V+', american: '5.8' }
  ];

  it('nimmt im Durchschnitt-Modus die Kommazahl und zeigt Ø + Anzahl Routen', () => {
    const c = dayChart(days, 'average');
    expect(c.values).toEqual([10.5, 13]);
    expect(c.labels).toEqual(['01.05.26', '08.05.26']);
    expect(c.tooltips[0]).toEqual(['Ø 6b', '2 Routen']);
    expect(c.min).toBe(9);
    expect(c.max).toBe(14);
  });

  it('nimmt im Peak-Modus den höchsten Grad und nennt die Route', () => {
    const c = dayChart(days, 'peak');
    expect(c.values).toEqual([11, 13]);
    expect(c.tooltips[1]).toEqual(['Peak: 6c', 'Kante', '1 Route']);
  });

  it('öffnet beim Klick nur im Peak-Modus eine Route', () => {
    expect(routeForPoint(days, 'peak', 1)).toBe(9);
    expect(routeForPoint(days, 'average', 1)).toBeNull();
    expect(routeForPoint(days, 'peak', 5)).toBeNull();
  });

  it('beschriftet die Y-Achse in der Skala des Users, Zwischenwerte bleiben leer', () => {
    expect(rankLabel(1, grades, 'uiaa')).toBe('V+');
    expect(rankLabel(0, grades, 'american')).toBe('5.7');
    expect(rankLabel(0.5, grades, 'french')).toBe('');
    expect(rankLabel(99, grades, 'french')).toBe('');
  });

  it('kürzt das Datum für die X-Achse', () => {
    expect(shortDate('2026-12-03')).toBe('03.12.26');
  });

  it('kommt ohne Klettertage aus', () => {
    expect(dayChart([], 'average').values).toEqual([]);
  });
});
