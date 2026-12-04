import { TestBed } from '@angular/core/testing';
import { GradePyramidComponent, barParts } from './grade-pyramid.component';

describe('GradePyramidComponent (#356)', () => {
  const rows = [
    { grade: '7a', rank: 20, total: 1, onsight: 0, flash: 0, redpoint: 1 },
    { grade: '6a', rank: 14, total: 4, onsight: 1, flash: 1, redpoint: 2 }
  ];

  it('teilt einen Balken nach Begehungsart auf und lässt leere Teile weg', () => {
    const parts = barParts({ onsight: 1, flash: 0, redpoint: 3 }, 4);
    expect(parts.map(p => p.key)).toEqual(['onsight', 'redpoint']);
    expect(parts[1].percent).toBe(75);
  });

  it('zeichnet pro Grad einen Balken, der längste ist 100 %', () => {
    const fixture = TestBed.createComponent(GradePyramidComponent);
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('split', { onsight: 1, flash: 1, redpoint: 3 });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const grades = Array.from(el.querySelectorAll('.grade')).map(g => g.textContent?.trim());
    expect(grades).toEqual(['7a', '6a']);
    const bars = el.querySelectorAll<HTMLElement>('.bar');
    expect(bars[0].style.width).toBe('25%');
    expect(bars[1].style.width).toBe('100%');
    expect(el.textContent).toContain('6a: 4 Routen – 1 Onsight, 1 Flash, 2 Rotpunkt');
    expect(el.querySelector('.split-bar')?.getAttribute('aria-label')).toBe('Onsight 20 %, Flash 20 %, Rotpunkt 60 %');
  });

  it('zeigt ohne Begehungen keine Aufteilung', () => {
    const fixture = TestBed.createComponent(GradePyramidComponent);
    fixture.componentRef.setInput('rows', []);
    fixture.componentRef.setInput('split', { onsight: 0, flash: 0, redpoint: 0 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.split')).toBeNull();
  });
});
