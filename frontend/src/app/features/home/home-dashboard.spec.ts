import { Appointment } from '../../../services/areas.service';
import { ProjectRoute } from '../../../services/user.service';
import { DailyWeather } from '../../../services/weather.service';
import {
  dryWeekendAreas, nextOwnSession, sessionsForProjects, weatherForDay,
  weekendCandidates, weekendDays, worstRisk, WeekendArea
} from './home-dashboard';

const day = (date: string, prob: number, sum = 0): DailyWeather => ({
  date, weatherCode: prob > 60 ? 61 : 1, description: '', tempMax: 15, tempMin: 5,
  precipitationSum: sum, precipitationProbability: prob, windSpeedMax: 10
});

const project = (areaId: number): ProjectRoute => ({
  routeId: areaId * 10, routeName: 'R', grade: '6a', areaId, areaName: 'A', attempts: 2, lastTried: '2026-11-01'
});

describe('Startseite „Dein Überblick“ (#379)', () => {
  it('weekendDays: unter der Woche das kommende Sa/So, am Samstag heute+morgen, am Sonntag nur heute', () => {
    expect(weekendDays(new Date(2026, 11, 3))).toEqual(['2026-12-05', '2026-12-06']); // Do
    expect(weekendDays(new Date(2026, 11, 5))).toEqual(['2026-12-05', '2026-12-06']); // Sa
    expect(weekendDays(new Date(2026, 11, 6))).toEqual(['2026-12-06']);               // So
  });

  it('nextOwnSession nimmt die früheste, die nicht schon länger vorbei ist', () => {
    const now = new Date('2026-12-04T12:00:00Z');
    const list = [
      { id: 1, title: 'a', date: '2026-12-10T08:00:00Z' },
      { id: 2, title: 'b', date: '2026-12-01T08:00:00Z' },
      { id: 3, title: 'c', date: '2026-12-06T08:00:00Z' }
    ] as Appointment[];
    expect(nextOwnSession(list, now)?.id).toBe(3);
    expect(nextOwnSession([], now)).toBeNull();
  });

  it('weatherForDay findet den Tag oder null', () => {
    const days = [day('2026-12-05', 10)];
    expect(weatherForDay(days, '2026-12-05')?.date).toBe('2026-12-05');
    expect(weatherForDay(days, '2026-12-20')).toBeNull();
    expect(weatherForDay(undefined, '2026-12-05')).toBeNull();
  });

  it('weekendCandidates: eigene zuerst, ohne doppelte, mit Limit', () => {
    expect(weekendCandidates([5, 2, 5], [1, 2, 3, 4, 6, 7], 4)).toEqual([
      { id: 5, personal: true }, { id: 2, personal: true }, { id: 1, personal: false }, { id: 3, personal: false }
    ]);
  });

  it('dryWeekendAreas: nur mit trockenem Tag, trockenste und eigene zuerst', () => {
    const a = (id: number, personal: boolean, ...days: DailyWeather[]): WeekendArea => ({ areaId: id, areaName: 'G' + id, personal, days });
    const result = dryWeekendAreas([
      a(1, false, day('s', 10), day('t', 80)),
      a(2, false, day('s', 10), day('t', 10)),
      a(3, true, day('s', 10), day('t', 90)),
      a(4, true, day('s', 90), day('t', 90))
    ]);
    expect(result.map(r => r.areaId)).toEqual([2, 3, 1]);
  });

  it('worstRisk nimmt den schlechtesten Tag', () => {
    expect(worstRisk([day('s', 10), day('t', 40)])).toBe('maybe');
    expect(worstRisk([day('s', 10), day('t', 90)])).toBe('rain');
    expect(worstRisk([day('s', 10)])).toBe('dry');
  });

  it('sessionsForProjects: nur Projekt-Gebiete, nicht eigene/volle, fehlende Leute zuerst', () => {
    const s = (id: number, areaId: number, date: string, extra: Partial<Appointment> = {}) =>
      ({ id, title: 't', areaId, date, participantCount: 1, minParticipants: null, maxParticipants: null, ...extra }) as Appointment;
    const upcoming = [
      s(1, 7, '2026-12-05T08:00:00Z'),
      s(2, 7, '2026-12-08T08:00:00Z', { minParticipants: 3 }),       // braucht noch Leute → zuerst
      s(3, 9, '2026-12-05T08:00:00Z'),                                 // kein Projekt-Gebiet
      s(4, 7, '2026-12-06T08:00:00Z', { isSubscribed: true }),         // schon dabei
      s(5, 7, '2026-12-06T08:00:00Z', { maxParticipants: 1 }),         // voll
      s(6, 7, '2026-12-06T08:00:00Z', { createdByUserId: 42 })         // selbst erstellt
    ];
    expect(sessionsForProjects(upcoming, [project(7)], 42).map(a => a.id)).toEqual([2, 1]);
    expect(sessionsForProjects(upcoming, [], 42)).toEqual([]);
  });
});
