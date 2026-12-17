import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AreaDetailComponent } from './area-detail.component';
import { environment } from '../../../environments/environment';

/** Gebietsseite: Abschnitt „Klassiker“ (#325, OpenSpec routen-begehungen). */
describe('AreaDetailComponent – Klassiker', () => {
  let http: HttpTestingController;

  function setup(): { el: HTMLElement; detect: () => void } {
    TestBed.configureTestingModule({
      imports: [AreaDetailComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '3' })), queryParamMap: of(convertToParamMap({ tab: 'routen' })), snapshot: { paramMap: convertToParamMap({ id: '3' }), queryParamMap: convertToParamMap({ tab: 'routen' }) } } }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AreaDetailComponent);
    fixture.detectChanges();
    // Gebiet laden, damit die Seite ihren Inhalt zeigt
    http.match(r => r.url === `${environment.apiUrl}/api/areas/3`).forEach(r => r.flush({ id: 3, name: 'Sandwand', sectors: [] }));
    http.match(r => r.url.endsWith('/api/areas/3/sectors')).forEach(r => r.flush([{ id: 6, areaId: 3, name: 'Wand' }]));
    fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, detect: () => fixture.detectChanges() };
  }

  function classicsRequests() {
    return http.match(r => r.url.includes('/api/areas/3/classics'));
  }

  it('zeigt die Klassiker mit Link zur Route', () => {
    const { el, detect } = setup();
    const reqs = classicsRequests();
    expect(reqs.length).toBe(1);
    reqs[0].flush([{ id: 11, name: 'Schattenkante', sectorId: 6, sectorName: 'Wand', grade: '6b', ascentCount: 12, lastAscentDate: '2026-11-03' }]);
    detect();

    const section = el.querySelector('.classics');
    expect(section?.textContent).toContain('Schattenkante');
    expect(section?.textContent).toContain('12× geklettert');
    expect(section?.querySelector('a')?.getAttribute('href')).toBe('/routes/11');
  });

  it('blendet den Abschnitt ohne Klassiker aus', () => {
    const { el, detect } = setup();
    classicsRequests().forEach(r => r.flush([]));
    detect();

    expect(el.querySelector('.classics')).toBeNull();
  });
});
