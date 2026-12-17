import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, Subject } from 'rxjs';
import { SkeletonComponent, SkeletonVariant } from './skeleton.component';
import { AreasPageComponent } from '../features/areas/areas-page.component';
import { AppointmentsPageComponent } from '../features/appointments/appointments-page.component';
import { Appointment, AreasService } from '../../services/areas.service';
import { UserService } from '../../services/user.service';
import { WeatherService } from '../../services/weather.service';
import { AuthService } from '../../services/auth.service';
import { FavoritesService } from '../../services/favorites.service';

/** Lade-Platzhalter statt „wird geladen“-Text (#507, OpenSpec lade-platzhalter). */

@Component({
  standalone: true,
  imports: [SkeletonComponent],
  template: `<app-skeleton [variant]="variant" [count]="count" />`
})
class HostComponent {
  variant: SkeletonVariant = 'card';
  count = 3;
}

describe('SkeletonComponent', () => {
  function render(variant: SkeletonVariant, count: number): HTMLElement {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.variant = variant;
    fixture.componentInstance.count = count;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('zeigt so viele Platzhalter der gewählten Form wie verlangt', () => {
    const el = render('card', 6);
    expect(el.querySelectorAll('.sk-card').length).toBe(6);
    expect(el.querySelectorAll('.sk-media').length).toBe(6);
  });

  it('Zeilen-Platzhalter haben Symbol und zwei Textzeilen', () => {
    const el = render('row', 2);
    expect(el.querySelectorAll('.sk-row').length).toBe(2);
    expect(el.querySelectorAll('.sk-row .sk-line').length).toBe(4);
  });

  it('versteckt die grauen Flächen vor Screenreadern', () => {
    const el = render('text', 3);
    const blocks = Array.from(el.querySelectorAll('.sk'));
    expect(blocks.length).toBe(3);
    expect(blocks.every(b => b.getAttribute('aria-hidden') === 'true')).toBeTrue();
  });
});

describe('Gebietsliste im Ladezustand (#507)', () => {
  it('zeigt Karten-Platzhalter statt „Gebiete werden geladen...“', () => {
    TestBed.configureTestingModule({
      imports: [AreasPageComponent],
      providers: [
        provideRouter([]),
        // Antwort kommt nie → Seite bleibt im Ladezustand
        { provide: AreasService, useValue: { getAreas: () => NEVER } },
        { provide: UserService, useValue: { getPreferredScale: () => of('french') } },
        { provide: WeatherService, useValue: { getAllAreas: () => of([]) } },
        { provide: FavoritesService, useValue: { ids: signal(new Set<number>()), isFavorite: () => false, toggle: () => {} } }
      ]
    });
    const fixture = TestBed.createComponent(AreasPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const busy = el.querySelector('[aria-busy="true"]');
    expect(busy).not.toBeNull();
    expect(busy!.querySelectorAll('.sk-card').length).toBe(6);
    expect(busy!.querySelector('[role="status"]')?.textContent).toContain('Gebiete werden geladen');
    expect(el.querySelector('.spinner')).toBeNull();
  });
});

describe('Sessions-Seite im Ladezustand (#507)', () => {
  it('zeigt Zeilen-Platzhalter statt „Termine werden geladen...“', () => {
    TestBed.configureTestingModule({
      imports: [AppointmentsPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas: () => of([]), getAppointmentsInRange: () => new Subject<Appointment[]>() } },
        { provide: AuthService, useValue: { isAuthenticated: () => false } },
        { provide: FavoritesService, useValue: { isFavorite: () => false, favoriteIds: [] } }
      ]
    });
    const fixture = TestBed.createComponent(AppointmentsPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelectorAll('.list-skeleton .sk-row').length).toBe(4);
    expect(el.querySelector('.list-skeleton [role="status"]')?.textContent).toContain('Sessions werden geladen');
    expect(el.querySelector('.spinner')).toBeNull();
  });
});

describe('Logbuch im Ladezustand (#507)', () => {
  it('zeigt Platzhalter, bis Statistik und Begehungen geladen sind', async () => {
    const { UserProfileComponent } = await import('../user-profile/user-profile.component');
    const { GradeService } = await import('../../services/grade.service');
    const { ActivatedRoute } = await import('@angular/router');
    const stats = new Subject<any>();
    const progress = new Subject<any[]>();
    TestBed.configureTestingModule({
      imports: [UserProfileComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { view: 'logbook' } } } },
        { provide: UserService, useValue: {
          getMe: () => of({ id: 1, username: 'mo', email: 'x@y', memberSince: '2026-01-01' }),
          getStats: () => stats.asObservable()
        } },
        { provide: AreasService, useValue: { getMyProgress: () => progress.asObservable() } },
        { provide: GradeService, useValue: { getGrades: () => of([]) } },
        { provide: AuthService, useValue: { isAuthenticated: () => true, getUserId: () => 1 } }
      ]
    });
    const fixture = TestBed.createComponent(UserProfileComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.logbook-skeleton')).not.toBeNull();

    stats.next({ totalClimbed: 3, openProjects: 1, favoriteArea: 'Gupf' });
    fixture.detectChanges();
    expect(el.querySelector('.logbook-skeleton')).not.toBeNull();   // Begehungen fehlen noch

    progress.next([]);
    fixture.detectChanges();
    expect(el.querySelector('.logbook-skeleton')).toBeNull();
    expect(el.querySelector('.stats')).not.toBeNull();
  });
});
