import { DailyWeather, dayLabel, isDryDay, rainRisk, weatherIcon } from './weather.service';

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

  it('teilt Tage in trocken, Regen möglich und Regentag ein (#362)', () => {
    expect(rainRisk(day({}))).toBe('dry');
    expect(rainRisk(day({ precipitationProbability: 45 }))).toBe('maybe');
    expect(rainRisk(day({ precipitationSum: 1.5 }))).toBe('maybe');
    expect(rainRisk(day({ windSpeedMax: 50 }))).toBe('maybe');
    expect(rainRisk(day({ precipitationProbability: 61 }))).toBe('rain');
    expect(rainRisk(day({ precipitationSum: 2 }))).toBe('rain');
    expect(rainRisk(day({ weatherCode: 95 }))).toBe('rain');
  });

  it('Schnee, gefrierender Regen und Frost sind nie grün (#380)', () => {
    // So kam es am 04.12.2026 wirklich von Open-Meteo: 0 % Regen, aber gefrierender Niesel bei −4 °C
    expect(rainRisk(day({ weatherCode: 56, tempMax: -4 }))).toBe('rain');
    expect(rainRisk(day({ weatherCode: 66 }))).toBe('rain');
    expect(rainRisk(day({ weatherCode: 77 }))).toBe('maybe');   // Schneegriesel
    expect(rainRisk(day({ weatherCode: 71 }))).toBe('maybe');   // leichter Schnee
    expect(rainRisk(day({ weatherCode: 51 }))).toBe('maybe');   // Niesel
    expect(rainRisk(day({ weatherCode: 45, tempMax: -6 }))).toBe('maybe'); // Nebel + Frost
    expect(rainRisk(day({ tempMax: 2 }))).toBe('maybe');
    expect(rainRisk(day({ tempMax: 3 }))).toBe('dry');
    expect(isDryDay(day({ weatherCode: 3 }))).toBeTrue();       // bedeckt ist ok
  });

  it('beschriftet Heute, Morgen und Wochentage', () => {
    const today = new Date(2026, 11, 4); // Freitag
    expect(dayLabel('2026-12-04', today)).toBe('Heute');
    expect(dayLabel('2026-12-05', today)).toBe('Morgen');
    expect(dayLabel('2026-12-06', today)).toBe('So');
    expect(dayLabel('2026-12-07', today)).toBe('Mo');
  });

  it('wählt passende Symbole', () => {
    expect(weatherIcon(0)).toBe('sonne');
    expect(weatherIcon(63)).toBe('regen');
    expect(weatherIcon(73)).toBe('schnee');
    expect(weatherIcon(95)).toBe('gewitter');
    expect(weatherIcon(3)).toBe('wolke');
    expect(weatherIcon(45)).toBe('nebel');
    expect(weatherIcon(2)).toBe('heiter');
    expect(weatherIcon(81)).toBe('schauer');
    expect(weatherIcon(-1)).toBe('unbekannt');
  });
});
