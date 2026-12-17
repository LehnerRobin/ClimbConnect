import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AppointmentsPageComponent, ONLY_FAVORITES_KEY } from './appointments-page.component';
import { Appointment, AreasService } from '../../../services/areas.service';
import { AuthService } from '../../../services/auth.service';
import { FavoritesService } from '../../../services/favorites.service';

describe('AppointmentsPageComponent', () => {
  /** Jede Anfrage bekommt ein eigenes Subject – so bestimmt der Test, wann welche Antwort ankommt. */
  let requests: Subject<Appointment[]>[];
  /** Lieblingsgebiete des Test-Users; der Test setzt sie vor create(). */
  let favoriteIds: number[] = [];
  /** Angemeldet? Der Test setzt es vor create(). */
  let loggedIn = false;

  beforeEach(() => {
    favoriteIds = [];
    loggedIn = false;
    localStorage.removeItem(ONLY_FAVORITES_KEY);
  });
  afterEach(() => localStorage.removeItem(ONLY_FAVORITES_KEY));

  function create(): AppointmentsPageComponent {
    requests = [];
    const service = {
      getAreas: () => of([]),
      getAppointmentsInRange: () => {
        const s = new Subject<Appointment[]>();
        requests.push(s);
        return s.asObservable();
      }
    };
    TestBed.configureTestingModule({
      imports: [AppointmentsPageComponent],
      providers: [
        provideRouter([]), { provide: AreasService, useValue: service },
        // Anmeldestatus für „
                { provide: AuthService, useValue: { isAuthenticated: () => loggedIn } },
        {
          provide: FavoritesService,
          useValue: {
            isFavorite: (id: number) => favoriteIds.includes(id),
            get favoriteIds() { return favoriteIds; }
          }
        }
      ]
    });
    return TestBed.createComponent(AppointmentsPageComponent).componentInstance;
  }

  it('hält den Gäste-Knopf „Anmelden, um eine Session zu planen“ am Handy innerhalb des Bildschirms (#603)', () => {
    create();
    const fixture = TestBed.createComponent(AppointmentsPageComponent);
    fixture.detectChanges();
    const host = document.createElement('div');
    host.style.width = '320px'; // schmalstes Handy
    host.appendChild(fixture.nativeElement);
    document.body.appendChild(host);

    const btn = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.plan-btn')]
      .find(b => b.textContent!.includes('Anmelden'))!;
    expect(btn).toBeDefined();
    expect(btn.getBoundingClientRect().right).toBeLessThanOrEqual(host.getBoundingClientRect().right + 0.5);
    host.remove();
  });

  it('lässt dem Session-Titel genug Platz, auch wenn die Dudes-Anzeige viele Abzeichen hat (#590)', () => {
    create();
    const fixture = TestBed.createComponent(AppointmentsPageComponent);
    const page = fixture.componentInstance;
    fixture.detectChanges(); // ngOnInit lädt den aktuellen Monat
    page.year = 2026;
    page.month = 11;
    page.loadMonth();
    requests[requests.length - 1].next([{
      id: 1, areaId: 1, areaName: 'Adlerhorst (Traunstein)', title: 'Good', date: '2026-12-17T21:30:00Z',
      participantCount: 1, minParticipants: 2, maxParticipants: 3, isSubscribed: true
    }]);
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);

    const row = fixture.nativeElement.querySelector('.appointment-row') as HTMLElement;
    row.style.width = '458px'; // Breite wie in der Meldung gemessen
    const title = row.querySelector('.title') as HTMLElement;
    const lineHeight = parseFloat(getComputedStyle(title).lineHeight) || 24;

    // Vorher: 2 px breit, 4 Zeilen hoch („G-o-o-d“)
    expect(title.getBoundingClientRect().width).toBeGreaterThan(30);
    expect(title.getBoundingClientRect().height).toBeLessThan(lineHeight * 1.5);
    fixture.nativeElement.remove();
  });

  /**
   * Dezember 2026 – das Raster reicht von Mo 30.11. bis So 3.1.2027.
   * Zeiten in UTC; in Wien ist es eine Stunde später (Winterzeit).
   */
  const december: Appointment[] = [
    { id: 1, areaId: 1, title: 'A', date: '2026-12-03T08:00:00Z', participantCount: 3 },
    { id: 2, areaId: 2, title: 'B', date: '2026-12-03T15:00:00Z', participantCount: 5 },
    { id: 3, areaId: 1, title: 'C', date: '2026-12-10T22:30:00Z', participantCount: 2 }, // 23:30 in Wien → 10.12.
    { id: 4, areaId: 1, title: 'D', date: '2026-11-30T10:00:00Z', participantCount: 4 }, // Rand-Tag Vormonat
    { id: 5, areaId: 1, title: 'E', date: '2026-12-31T23:30:00Z', participantCount: 1 }, // in Wien schon 1.1.2027
    { id: 6, areaId: 1, title: 'F', date: '2027-01-05T10:00:00Z', participantCount: 9 }  // außerhalb des Rasters
  ];

  function loadDecember(): AppointmentsPageComponent {
    const page = create();
    page.year = 2026;
    page.month = 11;
    page.loadMonth();
    requests[0].next(december);
    return page;
  }

  const titles = (page: AppointmentsPageComponent) =>
    page.groups.map(g => `${g.key}: ${g.appointments.map(a => a.title).join(',')}`);

  it('zählt pro Wiener Tag die Leute und Termine – auch Rand-Tage, aber nichts außerhalb des Rasters', () => {
    const page = loadDecember();
    expect(page.dayStats).toEqual({
      '2026-12-03': { people: 8, appointments: 2 },
      '2026-12-10': { people: 2, appointments: 1 },
      '2026-11-30': { people: 4, appointments: 1 },
      '2027-01-01': { people: 1, appointments: 1 }
    });
  });

  it('listet ohne ausgewählten Tag nur die Tage des angezeigten Monats, nach Zeit sortiert', () => {
    const page = loadDecember();
    expect(titles(page)).toEqual(['2026-12-03: A,B', '2026-12-10: C']);
    expect(page.loading).toBeFalse();
  });

  it('filtert Kalender und Liste nach Gebiet', () => {
    const page = loadDecember();
    page.areaFilter = 2;
    expect(page.dayStats).toEqual({ '2026-12-03': { people: 5, appointments: 1 } });
    expect(titles(page)).toEqual(['2026-12-03: B']);
  });

  it('zeigt nach Klick auf einen Tag nur diesen Tag, ein zweiter Klick hebt das auf', () => {
    const page = loadDecember();
    page.selectDay('2026-11-30');
    expect(titles(page)).toEqual(['2026-11-30: D']);

    page.selectDay('2026-11-30');
    expect(page.selectedKey).toBeNull();
    expect(titles(page)).toEqual(['2026-12-03: A,B', '2026-12-10: C']);
  });

  it('setzt beim Blättern die Tagesauswahl zurück', () => {
    const page = loadDecember();
    page.selectDay('2026-12-03');
    page.nextMonth();
    expect(page.selectedKey).toBeNull();
    expect(page.year).toBe(2027);
    expect(page.month).toBe(0);
  });

  it('zeigt eine Fehlermeldung, wenn das Laden fehlschlägt', () => {
    const page = create();
    page.loadMonth();
    requests[0].error(new Error('offline'));
    expect(page.errorMessage).toBe('Sessions konnten nicht geladen werden.');
    expect(page.loading).toBeFalse();
  });

  it('zeigt beim schnellen Blättern den zuletzt gewählten Monat, auch wenn eine alte Antwort später kommt (#295)', () => {
    const page = create();
    page.year = 2026;
    page.month = 11; // Dezember
    page.loadMonth();   // Anfrage 0: Dezember
    page.nextMonth();   // Anfrage 1: Jänner 2027

    // Jänner antwortet zuerst …
    requests[1].next([{ id: 2, title: 'Jänner', date: '2027-01-20T10:00:00Z' }]);
    // … die alte Dezember-Antwort kommt zu spät.
    requests[0].next([{ id: 1, title: 'Dezember', date: '2026-12-15T10:00:00Z' }]);

    expect(page.groups.flatMap(g => g.appointments.map(a => a.title))).toEqual(['Jänner']);
    expect(page.loading).toBeFalse();
  });

  describe('Nur Favoriten', () => {
    it('zeigt in Kalender und Liste nur Sessions in Lieblingsgebieten', () => {
      favoriteIds = [2];
      const page = loadDecember();
      page.toggleFavorites();
      expect(page.onlyFavorites).toBeTrue();
      expect(page.dayStats).toEqual({ '2026-12-03': { people: 5, appointments: 1 } });
      expect(titles(page)).toEqual(['2026-12-03: B']);
    });

    it('zeigt nach dem Ausschalten wieder alle Sessions', () => {
      favoriteIds = [2];
      const page = loadDecember();
      page.toggleFavorites();
      page.toggleFavorites();
      expect(titles(page)).toEqual(['2026-12-03: A,B', '2026-12-10: C']);
    });

    it('bietet in der Gebietsauswahl nur Lieblingsgebiete an', () => {
      favoriteIds = [2];
      const page = loadDecember();
      page.areas = [{ id: 1, name: 'Adlerhorst' }, { id: 2, name: 'Burgfels' }] as never;
      page.toggleFavorites();
      expect(page.areaOptions.map(a => a.id)).toEqual([2]);
    });

    it('setzt ein gewähltes Gebiet zurück, wenn es kein Favorit ist', () => {
      favoriteIds = [2];
      const page = loadDecember();
      page.areaFilter = 1;
      page.toggleFavorites();
      expect(page.areaFilter).toBeNull();
    });

    it('behält ein gewähltes Gebiet, wenn es ein Favorit ist', () => {
      favoriteIds = [2];
      const page = loadDecember();
      page.areaFilter = 2;
      page.toggleFavorites();
      expect(page.areaFilter).toBe(2);
    });

        it('merkt sich den eingeschalteten Filter für den nächsten Besuch', () => {
      const page = loadDecember();
      page.toggleFavorites();
      expect(localStorage.getItem(ONLY_FAVORITES_KEY)).toBe('1');
      page.toggleFavorites();
      expect(localStorage.getItem(ONLY_FAVORITES_KEY)).toBeNull();
    });

    it('ist beim nächsten Besuch wieder an, wenn man angemeldet ist', () => {
      localStorage.setItem(ONLY_FAVORITES_KEY, '1');
      loggedIn = true;
      const page = create();
      page.ngOnInit();
      expect(page.onlyFavorites).toBeTrue();
    });

    it('bleibt für Gäste aus, auch wenn noch etwas gespeichert ist', () => {
      localStorage.setItem(ONLY_FAVORITES_KEY, '1');
      const page = create();
      page.ngOnInit();
      expect(page.onlyFavorites).toBeFalse();
    });

    it('erkennt, dass es noch keine Lieblingsgebiete gibt', () => {
      favoriteIds = [];
      const page = loadDecember();
      expect(page.hasNoFavorites).toBeFalse();
      page.toggleFavorites();
      expect(page.hasNoFavorites).toBeTrue();
    });
  });

  it('zeigt einen laufenden Termin nicht als vergangen (#242)', () => {
    const page = create();
    const started = new Date(Date.now() - 60_000).toISOString();
    expect(page.isPast({ id: 1, title: 'X', date: started, isRunning: true })).toBeFalse();
    expect(page.isPast({ id: 2, title: 'Y', date: started, isRunning: false })).toBeTrue();
  });
});
