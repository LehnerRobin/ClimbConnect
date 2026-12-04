import { dryAreaCount, weatherByArea } from './map-pins';
import { AreaWeatherSummary, DailyWeather } from '../../../services/weather.service';

describe('Wetter-Karte: Ampel pro Gebiet', () => {
  const day = (code: number, prob: number, tempMax = 15): DailyWeather =>
    ({ date: '2026-12-05', weatherCode: code, precipitationProbability: prob, precipitationSum: 0, tempMax, tempMin: 5, windSpeedMax: 10, description: '' }) as DailyWeather;

  const list: AreaWeatherSummary[] = [
    { areaId: 1, days: [day(1, 0), day(63, 90)] },
    { areaId: 2, days: [day(1, 0)] },
    { areaId: 3, days: [] }
  ];

  it('nimmt den gewählten Tag und lässt Gebiete ohne Vorhersage weg', () => {
    expect(weatherByArea(list, 0)).toEqual({ 1: 'dry', 2: 'dry' });
    expect(weatherByArea(list, 1)).toEqual({ 1: 'rain' });
    expect(weatherByArea(null, 0)).toEqual({});
  });

  it('zählt trockene Gebiete', () => {
    expect(dryAreaCount(weatherByArea(list, 0))).toBe(2);
    expect(dryAreaCount(weatherByArea(list, 1))).toBe(0);
  });
});
