import { appleMapsDirections, googleMapsDirections, isAppleDevice } from './navigation-links';

/** „Navigation starten“ (#351). */
describe('navigation-links', () => {
  it('baut die Google-Maps-Route mit gerundeten Koordinaten', () => {
    expect(googleMapsDirections(48.2843571234, 14.211311))
      .toBe('https://www.google.com/maps/dir/?api=1&destination=48.284357,14.211311');
  });

  it('baut die Apple-Karten-Route', () => {
    expect(appleMapsDirections(48.1, 14.2)).toBe('https://maps.apple.com/?daddr=48.1,14.2');
  });

  it('erkennt Apple-Geräte', () => {
    expect(isAppleDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBeTrue();
    expect(isAppleDevice('Mozilla/5.0 (Linux; Android 15; Pixel 9)')).toBeFalse();
  });
});
