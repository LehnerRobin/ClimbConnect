import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SeilComponent, gelenk, griff, seilAnzeige } from './seil.component';

describe('SeilComponent', () => {
  it('zeigt das Seil auf der Startseite immer, auf Unterseiten nur am PC und im Admin-Bereich nie', () => {
    expect(seilAnzeige('/home')).toBe('immer');
    expect(seilAnzeige('/home?x=1')).toBe('immer');
    expect(seilAnzeige('/areas/41')).toBe('nur-pc');
    expect(seilAnzeige('/admin?tab=areas')).toBe('nie');
    expect(seilAnzeige('/admin/faelle/3')).toBe('nie');
  });

  it('bewegt linke und rechte Seite gegengleich', () => {
    expect(griff(0)).toBeCloseTo(13);
    expect(griff(0.5)).toBeCloseTo(-13);
    expect(griff(0.2 + 0.5)).toBeCloseTo(-griff(0.2));
    expect(griff(1.2)).toBeCloseTo(griff(0.2));
  });

  it('setzt das Gelenk gleich weit von beiden Enden', () => {
    const g = gelenk([0, 0], [0, 10], 14, 1);
    expect(Math.hypot(g[0], g[1])).toBeCloseTo(14);
    expect(Math.hypot(g[0], g[1] - 10)).toBeCloseTo(14);
  });

  it('ist für Screenreader unsichtbar', () => {
    TestBed.configureTestingModule({ imports: [SeilComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SeilComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute('aria-hidden')).toBe('true');
  });
});
