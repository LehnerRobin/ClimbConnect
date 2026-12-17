import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { EmptyStateComponent } from './empty-state.component';
import { HomePageComponent } from '../features/home/home-page.component';
import { HomeMapComponent } from '../features/home/home-map.component';
import { HomeDashboardComponent } from '../features/home/home-dashboard.component';
import { HomeCommunityComponent } from '../features/home/home-community.component';
import { AreasPageComponent } from '../features/areas/areas-page.component';
import { AreaDetailComponent } from '../features/areas/area-detail.component';
import { Area, AreasService } from '../../services/areas.service';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { WeatherService } from '../../services/weather.service';
import { FavoritesService } from '../../services/favorites.service';
import { environment } from '../../environments/environment';

/** Leere Zustände ohne „0“, mit nächster Aktion (#497, OpenSpec leere-zustaende). */

describe('EmptyStateComponent', () => {
  function render(inputs: Partial<EmptyStateComponent>): HTMLElement {
    TestBed.configureTestingModule({ imports: [EmptyStateComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(EmptyStateComponent);
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('zeigt Titel, Text und einen Knopf zur nächsten Aktion', () => {
    const el = render({ title: 'Noch keine Session geplant', text: 'Plane die erste.', actionLabel: 'Session planen', actionLink: '/appointments/new' });
    expect(el.querySelector('.empty-title')?.textContent).toContain('Noch keine Session geplant');
    expect(el.querySelector('.empty-text')?.textContent).toContain('Plane die erste.');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/appointments/new');
    expect(el.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('zeigt ohne Aktion keinen Knopf', () => {
    const el = render({ text: 'Nichts gefunden.' });
    expect(el.querySelector('a')).toBeNull();
  });
});

describe('Startseite ohne Nullen (#497)', () => {
  function render(areas: Partial<Area>[]): HTMLElement {
    TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas: () => of(areas), getUpcomingAppointments: () => of([]) } },
        { provide: UserService, useValue: { getPreferredScale: () => of('french') } },
        { provide: AuthService, useValue: { getUsername: () => null, isAuthenticated: () => false } }
      ]
    });
    // Karte, Dashboard und Community brauchen eigene Daten – für diesen Test unwichtig
    TestBed.overrideComponent(HomePageComponent, {
      remove: { imports: [HomeMapComponent, HomeDashboardComponent, HomeCommunityComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] }
    });
    const fixture = TestBed.createComponent(HomePageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('zeigt „0 heute“ nicht, aber „2 heute“', () => {
    const el = render([
      { id: 41, name: 'Steinbruch Dörnbach', todayVisitors: 2 },
      { id: 31, name: 'Gupf', todayVisitors: 0 }
    ]);
    const chips = Array.from(el.querySelectorAll('.glass-chip')).map(c => c.textContent!.trim());
    expect(chips).toContain('2 heute');
    expect(chips).not.toContain('0 heute');
  });

  it('zeigt im leeren Startbild einen Knopf zur ersten Session', () => {
    const el = render([]);
    expect(el.querySelector('#session-title')?.textContent).toContain('Noch keine Session geplant');
    expect(el.querySelector('.ticket-action')?.getAttribute('href')).toBe('/appointments/new');
  });
});

describe('Gebietsliste ohne Nullen (#497)', () => {
  function render(areas: Partial<Area>[]): HTMLElement {
    TestBed.configureTestingModule({
      imports: [AreasPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas: () => of(areas) } },
        { provide: UserService, useValue: { getPreferredScale: () => of('french') } },
        { provide: WeatherService, useValue: { getAllAreas: () => of([]) } },
        { provide: FavoritesService, useValue: { ids: signal(new Set<number>()), isFavorite: () => false, toggle: () => {} } }
      ]
    });
    const fixture = TestBed.createComponent(AreasPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('Kopf und Karte zeigen keine 0-Zähler', () => {
    const el = render([{ id: 1, name: 'Ruhig', todayVisitors: 0, todayAppointments: 0, nextWeekVisitors: 0 }]);
    const head = el.querySelector('.band-stats')!.textContent!;
    expect(head).toContain('1');            // „1 Gebiete“ bleibt
    expect(head).not.toContain('Besucher heute');
    expect(head).not.toContain('Leute in den nächsten 7 Tagen');
    expect(el.querySelector('.area-card .image-badge')).toBeNull();
    expect(el.querySelector('.area-card .area-activity')).toBeNull();
  });

  it('Karte zeigt Werte über 0', () => {
    const el = render([{ id: 1, name: 'Belebt', todayVisitors: 3, todayAppointments: 1, nextWeekVisitors: 2 }]);
    expect(el.querySelector('.area-card .image-badge')?.textContent?.trim()).toBe('3 heute');
    expect(el.querySelector('.area-card .area-activity')?.textContent?.trim()).toBe('1 Session heute · Nächste 7 Tage: 2 Leute');
  });
});

describe('Gebietsseite ohne Nullen und mit Aktion (#497)', () => {
  function render(loggedIn: boolean, sectors: object[] = [], appointments: object[] = []): HTMLElement {
    TestBed.configureTestingModule({
      imports: [AreaDetailComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { isAuthenticated: () => loggedIn, getUserId: () => (loggedIn ? 1 : null), hasRole: () => false, getUsername: () => null, getToken: () => null } },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '31' })), queryParamMap: of(convertToParamMap({ tab: 'sessions' })), snapshot: { paramMap: convertToParamMap({ id: '31' }), queryParamMap: convertToParamMap({ tab: 'sessions' }), fragment: null } } }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AreaDetailComponent);
    fixture.detectChanges();
    http.match(r => r.url === `${environment.apiUrl}/api/areas/31`).forEach(r => r.flush({ id: 31, name: 'Gupf' }));
    http.match(r => r.url.endsWith('/api/areas/31/sectors')).forEach(r => r.flush(sectors));
    http.match(r => /\/areas\/31\/appointments/.test(r.url)).forEach(r => r.flush(appointments));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('zeigt im Kopf weder „0 Sektoren“ noch „0 Termine“', () => {
    const root = render(true);
    expect(root.querySelector('h1')?.textContent).toContain('Gupf');
    const chips = root.querySelector('.band-chips')?.textContent ?? '';
    expect(chips).not.toContain('0 Sektoren');
    expect(chips).not.toContain('0 Termine');
  });

  it('zeigt im Kopf bei genau einem „1 Sektor“ und „1 Session“ statt „1 Sektoren“/„1 Sessions“', () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const chips = render(true, [{ id: 1, name: 'Links' }], [{ id: 7, areaId: 31, title: 'Good', date: future, participantCount: 1 }])
      .querySelector('.band-chips')?.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(chips).toContain('1 Sektor');
    expect(chips).not.toContain('1 Sektoren');
    expect(chips).toContain('1 Session');
    expect(chips).not.toContain('1 Sessions');
  });

  it('zeigt im Kopf bei mehreren die Mehrzahl', () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const chips = render(true, [{ id: 1, name: 'Links' }, { id: 2, name: 'Rechts' }],
      [{ id: 7, areaId: 31, title: 'A', date: future }, { id: 8, areaId: 31, title: 'B', date: future }])
      .querySelector('.band-chips')?.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(chips).toContain('2 Sektoren');
    expect(chips).toContain('2 Sessions');
  });

  it('bietet ohne Sessions „Session hier planen“ an', () => {
    const btn = render(true).querySelector('app-empty-state a');
    expect(btn?.textContent).toContain('Session hier planen');
    expect(btn?.getAttribute('href')).toBe('/areas/31/appointments/new');
  });

  it('schickt Gäste zur Anmeldung', () => {
    const btn = render(false).querySelector('app-empty-state a');
    expect(btn?.textContent).toContain('Anmelden');
    expect(btn?.getAttribute('href')).toBe('/login');
  });
});

/** Einheitlicher Begriff „Session“ (#499, OpenSpec begriff-session). */
describe('Begriff „Session“ statt „Termin“ (#499)', () => {
  it('Sessions-Seite zeigt „Sessions“ und kein „Termin“', async () => {
    const { AppointmentsPageComponent } = await import('../features/appointments/appointments-page.component');
    TestBed.configureTestingModule({
      imports: [AppointmentsPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas: () => of([]), getAppointmentsInRange: () => of([]) } },
        { provide: AuthService, useValue: { isAuthenticated: () => true } },
        { provide: FavoritesService, useValue: { isFavorite: () => false, favoriteIds: [] } }
      ]
    });
    const fixture = TestBed.createComponent(AppointmentsPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Sessions');
    expect(text).not.toMatch(/termin/i);
  });

  it('Gebietsseite zeigt „Kommende Sessions“ und kein „Termin“', () => {
    TestBed.configureTestingModule({
      imports: [AreaDetailComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { isAuthenticated: () => true, getUserId: () => 1, hasRole: () => false, getUsername: () => null, getToken: () => null } },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '41' })), queryParamMap: of(convertToParamMap({ tab: 'sessions' })), snapshot: { paramMap: convertToParamMap({ id: '41' }), queryParamMap: convertToParamMap({ tab: 'sessions' }), fragment: null } } }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AreaDetailComponent);
    fixture.detectChanges();
    http.match(r => r.url === `${environment.apiUrl}/api/areas/41`).forEach(r => r.flush({ id: 41, name: 'Steinbruch Dörnbach' }));
    http.match(r => r.url.endsWith('/api/areas/41/sectors')).forEach(r => r.flush([]));
    http.match(r => /\/areas\/41\/appointments/.test(r.url)).forEach(r => r.flush([{ id: 5, areaId: 41, title: 'Abend', date: '2099-01-01T17:00:00Z', participantCount: 2 }]));
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Kommende Sessions');
    expect(text).not.toMatch(/termin/i);
  });
});
