import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LightboxComponent, LightboxService, ZoomableDirective } from './lightbox';

/** Testseite: ein vergrößerbares Foto und das Overlay (#251). */
@Component({
  standalone: true,
  imports: [ZoomableDirective, LightboxComponent],
  template: `<img appZoomable src="/uploads/test.jpg" alt="Haken"><app-lightbox></app-lightbox>`
})
class HostComponent {}

describe('Lightbox', () => {
  let service: LightboxService;
  let root: HTMLElement;
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    service = TestBed.inject(LightboxService);
    root = fixture.nativeElement;
  });

  const overlay = () => root.querySelector('.backdrop');

  it('öffnet das angeklickte Foto groß mit Alternativtext', () => {
    (root.querySelector('img[appZoomable]') as HTMLImageElement).click();
    fixture.detectChanges();
    expect(service.photo()?.alt).toBe('Haken');
    expect(service.photo()?.src).toContain('/uploads/test.jpg');
    expect(overlay()).not.toBeNull();
  });

  it('macht das Foto per Tastatur bedienbar', () => {
    const img = root.querySelector('img[appZoomable]') as HTMLImageElement;
    expect(img.getAttribute('tabindex')).toBe('0');
    expect(img.getAttribute('role')).toBe('button');
    img.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(service.photo()).not.toBeNull();
  });

  it('schließt mit Escape und per Klick auf den Hintergrund', () => {
    service.open('/a.jpg', 'A');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(service.photo()).toBeNull();

    service.open('/a.jpg', 'A');
    fixture.detectChanges();
    (overlay() as HTMLElement).click();
    expect(service.photo()).toBeNull();
  });

  it('schließt nicht beim Klick auf das große Bild selbst', () => {
    service.open('/a.jpg', 'A');
    fixture.detectChanges();
    (root.querySelector('.backdrop img') as HTMLImageElement).click();
    expect(service.photo()).not.toBeNull();
  });

  it('öffnet ohne Bildadresse nichts', () => {
    service.open('');
    expect(service.photo()).toBeNull();
  });
});
