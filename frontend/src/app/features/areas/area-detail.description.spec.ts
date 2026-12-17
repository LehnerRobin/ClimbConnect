import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AreaDetailComponent } from './area-detail.component';
import { environment } from '../../../environments/environment';

/** Gebietsbeschreibung am Handy einklappen, „mehr lesen“ (#503, OpenSpec beschreibung-einklappen). */
describe('AreaDetailComponent – Beschreibung „mehr lesen“', () => {
  const LONG = 'Ehemaliger Steinbruch am Rand von Linz, in dem seit den 1970er-Jahren geklettert wird. '.repeat(8);
  let fixture: ComponentFixture<AreaDetailComponent>;
  let el: HTMLElement;

  function setup(description: string): void {
    TestBed.configureTestingModule({
      imports: [AreaDetailComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '3' })), snapshot: { paramMap: convertToParamMap({ id: '3' }), queryParamMap: convertToParamMap({}) } } }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AreaDetailComponent);
    fixture.detectChanges();
    http.match(r => r.url === `${environment.apiUrl}/api/areas/3`)
      .forEach(r => r.flush({ id: 3, name: 'Sandwand', description, sectors: [] }));
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  /** Kürzung wie am Handy erzwingen (Karma läuft nicht mit 375 px) und neu messen. */
  function clampLikePhone(): void {
    const p = el.querySelector<HTMLElement>('#area-description')!;
    p.style.cssText = 'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;width:240px';
    (fixture.componentInstance as unknown as { measureDescription(): void }).measureDescription();
    fixture.detectChanges();
  }

  const toggle = (): HTMLButtonElement | null => el.querySelector('.description-toggle');

  it('zeigt bei langer, gekürzter Beschreibung den Knopf „mehr lesen“', () => {
    setup(LONG);
    clampLikePhone();
    expect(toggle()?.textContent).toContain('mehr lesen');
    expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
    expect(toggle()?.getAttribute('aria-controls')).toBe('area-description');
  });

  it('zeigt die Import-Notiz nicht im Text, sondern die Quelle klein darunter (#606)', () => {
    setup('4 bis 9 (UIAA). Region Salzkammergut. Infos nach bergsteigen.com (Stand 12/2026), Routen folgen.');
    expect(el.querySelector('#area-description')!.textContent!.trim()).toBe('4 bis 9 (UIAA). Region Salzkammergut.');
    expect(el.querySelector('.area-source')!.textContent!.trim()).toBe('Quelle: bergsteigen.com · Stand 12/2026');
  });

  it('zeigt ohne Quellen-Notiz keine Quellenzeile (#606)', () => {
    setup('Ehemaliger Steinbruch am Rand von Linz.');
    expect(el.querySelector('.area-source')).toBeNull();
  });

  it('zeigt bei kurzer Beschreibung keinen Knopf', () => {
    setup('Kleiner Fels am Waldrand.');
    clampLikePhone();
    expect(toggle()).toBeNull();
  });

  it('klappt mit dem Knopf auf und wieder zu', () => {
    setup(LONG);
    clampLikePhone();

    toggle()!.click();
    fixture.detectChanges();
    expect(el.querySelector('#area-description')!.classList).toContain('is-expanded');
    expect(toggle()!.textContent).toContain('weniger');
    expect(toggle()!.getAttribute('aria-expanded')).toBe('true');

    toggle()!.click();
    fixture.detectChanges();
    expect(el.querySelector('#area-description')!.classList).not.toContain('is-expanded');
    expect(toggle()!.textContent).toContain('mehr lesen');
    expect(toggle()!.getAttribute('aria-expanded')).toBe('false');
  });
});
