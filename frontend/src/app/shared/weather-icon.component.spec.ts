import { TestBed } from '@angular/core/testing';
import { WeatherIconComponent, WeatherIconKind } from './weather-icon.component';

/** Wettersymbole als SVG statt Emoji (#622). */
describe('WeatherIconComponent', () => {
  const zeichne = (kind: WeatherIconKind) => {
    const fixture = TestBed.createComponent(WeatherIconComponent);
    fixture.componentInstance.kind = kind;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('zeichnet für jede Wetterart ein Symbol ohne Emoji, für Screenreader versteckt', () => {
    const arten: WeatherIconKind[] = ['sonne', 'heiter', 'wolke', 'nebel', 'regen', 'schauer', 'schnee', 'gewitter', 'unbekannt', 'tropfen', 'wind'];
    for (const art of arten) {
      const el = zeichne(art);
      const svg = el.querySelector('svg')!;
      expect(svg).withContext(art).not.toBeNull();
      expect(svg.getAttribute('aria-hidden')).withContext(art).toBe('true');
      expect(svg.querySelectorAll('path, circle').length).withContext(art).toBeGreaterThan(0);
      expect(el.textContent!.trim()).withContext(art).toBe('');
    }
  });

  it('färbt nur die Sonne orange', () => {
    expect(zeichne('sonne').querySelector('.sonne')).not.toBeNull();
    expect(zeichne('wolke').querySelector('.sonne')).toBeNull();
  });
});
