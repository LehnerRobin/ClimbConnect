import { TestBed } from '@angular/core/testing';
import { PageBandComponent } from './page-band.component';

/** Lesbarkeit im Foto-Kopfbereich (Durchgang 17.12.2026): links hinter dem Text genug Schatten. */
describe('PageBandComponent – Schatten hinter dem Text', () => {
  function shade(): CSSStyleDeclaration {
    TestBed.configureTestingModule({ imports: [PageBandComponent] });
    const fixture = TestBed.createComponent(PageBandComponent);
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);
    return getComputedStyle((fixture.nativeElement as HTMLElement).querySelector('.band-shade')!);
  }

  /** Deckkraft der Schattenfarbe an den Stopps des ersten (waagrechten) Verlaufs. */
  function leftStops(style: CSSStyleDeclaration): number[] {
    const first = style.backgroundImage.split(/,\s*(?=linear-gradient)/)[0];
    return [...first.matchAll(/rgba\(\s*15,\s*14,\s*12,\s*([\d.]+)\)/g)].map(m => +m[1]);
  }

  it('ist bis zur Mitte (wo der Text steht) deutlich dunkel', () => {
    const [start, middle] = leftStops(shade());
    expect(start).toBeGreaterThanOrEqual(0.85);
    expect(middle).toBeGreaterThanOrEqual(0.6);
  });
});
