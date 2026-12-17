import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CarabinerSpinnerComponent } from './carabiner-spinner.component';

/** Testknopf: dunkler Hintergrund, helle Schrift – wie ein `cc-btn-dark`. */
@Component({
  standalone: true,
  imports: [CarabinerSpinnerComponent],
  template: `<button style="color: rgb(250, 240, 220); background: rgb(30, 28, 21)">
    <app-carabiner-spinner label="Anmeldung läuft" /> Meldet an …</button>`
})
class HostComponent {}

describe('CarabinerSpinnerComponent (#551)', () => {
  function render(): HTMLElement {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);
    return fixture.nativeElement as HTMLElement;
  }

  it('versteckt das Symbol vor Screenreadern und sagt stattdessen an, was passiert', () => {
    const root = render();
    expect(root.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    const status = root.querySelector('[role="status"]');
    expect(status?.textContent?.trim()).toBe('Anmeldung läuft');
    expect(status?.classList).toContain('sr-only');
    root.remove();
  });

  it('nimmt die Schriftfarbe des Knopfs an (hell auf dunklem Knopf)', () => {
    const root = render();
    const stroke = getComputedStyle(root.querySelector('svg path')!).stroke;
    expect(stroke).toBe('rgb(250, 240, 220)');
    root.remove();
  });

  it('dreht sich (Animation gesetzt)', () => {
    const root = render();
    const svg = root.querySelector('svg')!;
    // Bei „weniger Bewegung“ im Testbrowser wäre es „none“ – sonst läuft die Drehung
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const name = getComputedStyle(svg).animationName;
    if (reduce) expect(name).toBe('none');
    else expect(name).toContain('carabiner-spin');
    root.remove();
  });

  it('hat ohne Angabe den Standardtext „wird gespeichert“', () => {
    TestBed.configureTestingModule({ imports: [CarabinerSpinnerComponent] });
    const fixture = TestBed.createComponent(CarabinerSpinnerComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')?.textContent?.trim()).toBe('wird gespeichert');
  });
});
