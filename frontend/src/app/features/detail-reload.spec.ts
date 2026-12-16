import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, ParamMap, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AreaDetailComponent } from './areas/area-detail.component';
import { RouteDetailComponent } from './routes/route-detail.component';
import { PublicProfileComponent } from './users/public-profile.component';
import { AppointmentDetailComponent } from './appointments/appointment-detail.component';

/**
 * Detailseiten laden neu, wenn sich nur die ID in der Adresse ändert (#566).
 * Angular verwendet die Seite dann weiter – ohne Reaktion blieb der alte Inhalt stehen.
 */
describe('Detailseiten: Wechsel zur nächsten ID lädt neu (#566)', () => {
  let http: HttpTestingController;
  let params: BehaviorSubject<ParamMap>;

  function open<T>(component: Type<T>, id: string): ComponentFixture<T> {
    params = new BehaviorSubject(convertToParamMap({ id }));
    TestBed.configureTestingModule({
      imports: [component],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: params.asObservable(),
            get snapshot() { return { paramMap: params.value, queryParamMap: convertToParamMap({}), fragment: null }; }
          }
        }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    return fixture;
  }

  /** Simuliert z. B. die Vorwärts-Taste: gleiche Seite, neue ID. */
  function switchTo(id: string): void {
    params.next(convertToParamMap({ id }));
  }

  it('Gebietsseite: 41 → 31 zeigt das neue Gebiet', () => {
    const fixture = open(AreaDetailComponent, '41');
    http.match(r => /\/api\/areas\/41$/.test(r.url)).forEach(r => r.flush({ id: 41, name: 'Steinbruch Dörnbach' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Steinbruch Dörnbach');

    switchTo('31');
    const next = http.match(r => /\/api\/areas\/31$/.test(r.url));
    expect(next.length).toBe(1);
    next[0].flush({ id: 31, name: 'Gupf' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Gupf');
  });

  it('Gebietsseite: Sektoren des vorigen Gebiets verschwinden beim Wechsel', () => {
    const fixture = open(AreaDetailComponent, '41');
    http.match(r => r.url.endsWith('/api/areas/41/sectors')).forEach(r => r.flush([{ id: 6, areaId: 41, name: 'Linker Sektor' }]));
    expect(fixture.componentInstance.sectors.length).toBe(1);

    switchTo('31');
    expect(fixture.componentInstance.sectors).toEqual([]);
  });

  it('Routenseite: neue ID lädt die neue Route', () => {
    const fixture = open(RouteDetailComponent, '7');
    http.match(r => /\/api\/routes\/7(\?|$)/.test(r.url)).forEach(r => r.flush({ id: 7, sectorId: 1, name: 'Kante', grade: '6a' }));
    expect(fixture.componentInstance.route?.name).toBe('Kante');

    switchTo('8');
    expect(fixture.componentInstance.route).toBeUndefined();
    http.match(r => /\/api\/routes\/8(\?|$)/.test(r.url)).forEach(r => r.flush({ id: 8, sectorId: 1, name: 'Verschneidung', grade: '5c' }));
    expect(fixture.componentInstance.route?.name).toBe('Verschneidung');
  });

  it('Öffentliches Profil: neue ID lädt das neue Profil', () => {
    const fixture = open(PublicProfileComponent, '1');
    http.match(r => /\/api\/users\/1\/profile/.test(r.url))
      .forEach(r => r.flush({ id: 1, username: 'admin', memberSince: '2026-01-01', recentAscents: [] }));
    expect(fixture.componentInstance.profile?.username).toBe('admin');

    switchTo('2');
    const next = http.match(r => /\/api\/users\/2\/profile/.test(r.url));
    expect(next.length).toBe(1);
    next[0].flush({ id: 2, username: 'robin', memberSince: '2026-01-01', recentAscents: [] });
    expect(fixture.componentInstance.profile?.username).toBe('robin');
  });

  it('Session-Seite: neue ID (Input) lädt die neue Session', () => {
    const fixture = open(AppointmentDetailComponent, '5');
    fixture.componentRef.setInput('id', '5');
    fixture.detectChanges();
    http.match(r => /\/appointments\/5(\?|$)/.test(r.url)).forEach(r => r.flush({ id: 5, areaId: 41, title: 'Abendsession', date: null, participants: [] }));

    fixture.componentRef.setInput('id', '6');
    fixture.detectChanges();
    expect(http.match(r => /\/appointments\/6(\?|$)/.test(r.url)).length).toBe(1);
  });
});
