import { DailyWeather, dayLabel, isDryDay, weatherIcon } from './weather.service';

/** Wetter beim Gebiet (#348): Hilfsfunktionen. */
describe('weather helpers', () => {
  const day = (p: Partial<DailyWeather>): DailyWeather => ({
    date: '2026-12-05', weatherCode: 0, description: 'Sonnig', tempMax: 10, tempMin: 2,
    precipitationSum: 0, precipitationProbability: 0, windSpeedMax: 10, ...p
  });

  it('erkennt trockene Klettertage', () => {
    expect(isDryDay(day({}))).toBeTrue();
    expect(isDryDay(day({ precipitationProbability: 31 }))).toBeFalse();
    expect(isDryDay(day({ precipitationSum: 1.2 }))).toBeFalse();
    expect(isDryDay(day({ weatherCode: 95 }))).toBeFalse();
    expect(isDryDay(day({ windSpeedMax: 45 }))).toBeFalse();
    expect(isDryDay(day({ precipitationProbability: null }))).toBeTrue();
  });

  it('beschriftet Heute, Morgen und Wochentage', () => {
    const today = new Date(2026, 11, 4); // Freitag
    expect(dayLabel('2026-12-04', today)).toBe('Heute');
    expect(dayLabel('2026-12-05', today)).toBe('Morgen');
    expect(dayLabel('2026-12-06', today)).toBe('So');
    expect(dayLabel('2026-12-07', today)).toBe('Mo');
  });

  it('wählt passende Symbole', () => {
    expect(weatherIcon(0)).toBe('☀️');
    expect(weatherIcon(63)).toBe('🌧️');
    expect(weatherIcon(73)).toBe('❄️');
    expect(weatherIcon(95)).toBe('⛈️');
  });
});
