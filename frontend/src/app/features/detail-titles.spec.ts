import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AreaDetailComponent } from './areas/area-detail.component';
import { RouteDetailComponent } from './routes/route-detail.component';

/** Detailseiten zeigen nach dem Laden den Namen im Tab-Titel (#506, OpenSpec tab-titel). */
describe('Tab-Titel der Detailseiten', () => {
  let http: HttpTestingController;
  let title: Title;

  function open<T>(component: Type<T>, id: string): void {
    TestBed.configureTestingModule({
      imports: [component],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })), snapshot: { paramMap: convertToParamMap({ id }), queryParamMap: convertToParamMap({}) } } }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    title = TestBed.inject(Title);
    title.setTitle('vorher');
    TestBed.createComponent(component).detectChanges();
  }

  it('Gebietsseite: „Gebietsname · ClimbConnect“', () => {
    open(AreaDetailComponent, '41');
    http.match(r => /\/api\/areas\/41$/.test(r.url))
      .forEach(r => r.flush({ id: 41, name: 'Steinbruch Dörnbach', sectors: [] }));
    expect(title.getTitle()).toBe('Steinbruch Dörnbach · ClimbConnect');
  });

  it('Routenseite: „Routenname (Grad) · ClimbConnect“', () => {
    open(RouteDetailComponent, '7');
    http.match(r => /\/api\/routes\/7(\?|$)/.test(r.url))
      .forEach(r => r.flush({ id: 7, sectorId: 1, name: 'Kante', grade: '6a' }));
    expect(title.getTitle()).toBe('Kante (6a) · ClimbConnect');
  });

  it('Routenseite ohne Grad: nur der Name', () => {
    open(RouteDetailComponent, '8');
    http.match(r => /\/api\/routes\/8(\?|$)/.test(r.url))
      .forEach(r => r.flush({ id: 8, sectorId: 1, name: 'Projekt', grade: null }));
    expect(title.getTitle()).toBe('Projekt · ClimbConnect');
  });

  it('lässt den Titel bei einem Ladefehler unverändert', () => {
    open(AreaDetailComponent, '41');
    http.match(r => /\/api\/areas\/41$/.test(r.url))
      .forEach(r => r.flush('Fehler', { status: 500, statusText: 'Server Error' }));
    expect(title.getTitle()).toBe('vorher');
  });
});
