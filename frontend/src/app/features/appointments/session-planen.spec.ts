import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AppointmentFormComponent, isValidFutureDay } from './appointment-form.component';
import { AppointmentsPageComponent } from './appointments-page.component';
import { Appointment, AreasService } from '../../../services/areas.service';
import { AuthService } from '../../../services/auth.service';
import { FavoritesService } from '../../../services/favorites.service';
import { routes } from '../../app.routes';

/** „+ Session planen“ direkt auf der Sessions-Seite (#504, OpenSpec session-planen). */

/** yyyy-MM-dd für heute + n Tage (Ortszeit). */
function dayFromToday(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

describe('Route appointments/new (#504)', () => {
  it('steht vor appointments/:id, damit „new“ keine Session-ID ist', () => {
    const paths = routes.map(r => r.path);
    expect(paths).toContain('appointments/new');
    expect(paths.indexOf('appointments/new')).toBeLessThan(paths.indexOf('appointments/:id'));
  });
});

describe('isValidFutureDay (#504)', () => {
  it('übernimmt heute und spätere Tage', () => {
    expect(isValidFutureDay(dayFromToday(0))).toBeTrue();
    expect(isValidFutureDay(dayFromToday(4))).toBeTrue();
  });

  it('verwirft vergangene, ungültige und leere Angaben', () => {
    expect(isValidFutureDay(dayFromToday(-1))).toBeFalse();
    expect(isValidFutureDay('2099-02-31')).toBeFalse();
    expect(isValidFutureDay('20.12.2099')).toBeFalse();
    expect(isValidFutureDay(null)).toBeFalse();
  });
});

describe('AppointmentFormComponent – Session ohne festes Gebiet (#504)', () => {
  let service: { getAreas: jasmine.Spy; createAppointment: jasmine.Spy; getAppointmentById: jasmine.Spy };

  function create(params: Record<string, string>, query: Record<string, string> = {}) {
    service = {
      getAreas: jasmine.createSpy('getAreas').and.returnValue(of([{ id: 41, name: 'Steinbruch Dörnbach' }, { id: 31, name: 'Gupf' }])),
      createAppointment: jasmine.createSpy('createAppointment').and.returnValue(of({ id: 99 })),
      getAppointmentById: jasmine.createSpy('getAppointmentById').and.returnValue(of({}))
    };
    TestBed.configureTestingModule({
      imports: [AppointmentFormComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(params), queryParamMap: convertToParamMap(query) } } }
      ]
    });
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(AppointmentFormComponent);
    fixture.detectChanges();
    return fixture;
  }

  function fillValid(form: AppointmentFormComponent): void {
    form.form.title = 'Abendsession';
    form.form.date = dayFromToday(3);
    form.form.time = '18:00';
  }

  it('zeigt das Gebietsfeld und lädt die Gebiete, wenn kein Gebiet in der Adresse steht', () => {
    const fixture = create({});
    expect(fixture.componentInstance.pickArea).toBeTrue();
    expect(service.getAreas).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-area-picker')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.cc-back')?.getAttribute('href')).toBe('/appointments');
  });

  it('zeigt kein Gebietsfeld beim Weg über die Gebietsseite', () => {
    const fixture = create({ id: '41' });
    expect(fixture.componentInstance.pickArea).toBeFalse();
    expect(service.getAreas).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-area-picker')).toBeNull();
  });

  it('speichert ohne gewähltes Gebiet nicht und meldet es', () => {
    const form = create({}).componentInstance;
    fillValid(form);
    form.saveAppointment();
    expect(form.errorMessage).toBe('Bitte wähle ein Gebiet.');
    expect(service.createAppointment).not.toHaveBeenCalled();
  });

  it('legt die Session für das gewählte Gebiet an', () => {
    const form = create({}).componentInstance;
    fillValid(form);
    form.onAreaPicked({ id: 31, name: 'Gupf' });
    form.saveAppointment();
    expect(service.createAppointment).toHaveBeenCalledWith(31, jasmine.objectContaining({ title: 'Abendsession' }));
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/appointments', 99]);
  });

  it('übernimmt einen zukünftigen Kalendertag als Datum', () => {
    const day = dayFromToday(5);
    expect(create({}, { datum: day }).componentInstance.form.date).toBe(day);
  });

  it('nimmt bei vergangenem Kalendertag heute', () => {
    expect(create({}, { datum: dayFromToday(-3) }).componentInstance.form.date).toBe(dayFromToday(0));
  });
});

describe('AppointmentsPageComponent – „+ Session planen“ (#504)', () => {
  function create(loggedIn: boolean) {
    const service = { getAreas: () => of([]), getAppointmentsInRange: () => new Subject<Appointment[]>().asObservable() };
    TestBed.configureTestingModule({
      imports: [AppointmentsPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: service },
        { provide: AuthService, useValue: { isAuthenticated: () => loggedIn } },
        { provide: FavoritesService, useValue: { isFavorite: () => false, favoriteIds: [] } }
      ]
    });
    const fixture = TestBed.createComponent(AppointmentsPageComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('zeigt angemeldet den Knopf zum Formular', () => {
    const fixture = create(true);
    const btn: HTMLAnchorElement = fixture.nativeElement.querySelector('.plan-btn');
    expect(btn.textContent).toContain('+ Session planen');
    expect(btn.getAttribute('href')).toBe('/appointments/new');
  });

  it('gibt den gewählten Kalendertag mit', () => {
    const fixture = create(true);
    fixture.componentInstance.selectedKey = '2099-12-20';
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.plan-btn').getAttribute('href')).toBe('/appointments/new?datum=2099-12-20');
  });

  it('zeigt Gästen stattdessen den Hinweis zur Anmeldung', () => {
    const fixture = create(false);
    const btn: HTMLAnchorElement = fixture.nativeElement.querySelector('.plan-btn');
    expect(btn.textContent).toContain('Anmelden, um eine Session zu planen');
    expect(btn.getAttribute('href')).toBe('/login');
  });
});
