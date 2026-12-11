import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AdminService, AdminStats } from '../../services/admin.service';
import { AdminOverviewComponent, monthLabel, percent } from './admin-overview.component';

/** Admin-Übersicht mit Kennzahlen (#327, OpenSpec admin-dashboard). */
describe('AdminOverviewComponent', () => {
  let fixture: ComponentFixture<AdminOverviewComponent>;
  let admin: jasmine.SpyObj<AdminService>;

  const stats: AdminStats = {
    totals: { users: 12, areas: 3, sectors: 6, routes: 40, ascents: 77 },
    monthly: Array.from({ length: 12 }, (_, i) => ({
      month: `2026-${String(i + 1).padStart(2, '0')}`, newUsers: 1, ascents: i, sessions: 2, participants: 5
    })),
    topRoutes: [{ id: 5, name: 'Schattenkante', areaName: 'Sandwand', count: 9 }],
    topAreas: [],
    openWork: { pendingReports: 2, openModerationCases: 0, unreadFeedback: 1 },
    topos: { routesWithLine: 10, routesTotal: 40, topoImages: 4 }
  };

  function create(): HTMLElement {
    fixture = TestBed.createComponent(AdminOverviewComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    admin = jasmine.createSpyObj('AdminService', ['getStats']);
    TestBed.configureTestingModule({
      imports: [AdminOverviewComponent],
      providers: [{ provide: AdminService, useValue: admin }]
    });
  });

  it('zeigt Gesamtzahlen, offene Arbeit, Topo-Anteil und Top-Listen', () => {
    admin.getStats.and.returnValue(of(stats));
    const el = create();

    expect(el.textContent).toContain('Wartet auf euch');
    expect(el.textContent).toContain('77');
    expect(el.textContent).toContain('25 %');
    expect(el.textContent).toContain('Schattenkante');
    expect(el.textContent).toContain('66 Begehungen');   // 0+1+…+11
    expect(el.textContent).toContain('Noch keine Begehungen.'); // Top-Gebiete leer
    expect(el.querySelectorAll('canvas').length).toBe(2);
  });

  it('springt von der Kachel „Reports“ zum Reiter', () => {
    admin.getStats.and.returnValue(of(stats));
    const el = create();
    const emitted: string[] = [];
    fixture.componentInstance.openTab.subscribe(t => emitted.push(t));

    (el.querySelector('.ov-work') as HTMLButtonElement).click();

    expect(emitted).toEqual(['reports']);
  });

  it('meldet „Alles erledigt“ ohne offene Arbeit', () => {
    admin.getStats.and.returnValue(of({ ...stats, openWork: { pendingReports: 0, openModerationCases: 0, unreadFeedback: 0 } }));
    expect(create().textContent).toContain('Alles erledigt');
  });

  it('zeigt einen Fehler mit „Erneut versuchen“, das neu lädt', () => {
    admin.getStats.and.returnValue(throwError(() => new Error('weg')));
    const el = create();
    expect(el.textContent).toContain('konnten nicht geladen werden');

    admin.getStats.and.returnValue(of(stats));
    (el.querySelector('.ov-error button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(admin.getStats).toHaveBeenCalledTimes(2);
    expect(el.textContent).toContain('Benutzer');
  });

  it('Hilfsfunktionen: Monatsname und Prozent', () => {
    expect(monthLabel('2026-12')).toBe('Dez 26');
    expect(monthLabel('2027-01')).toBe('Jän 27');
    expect(percent(1, 3)).toBe(33);
    expect(percent(0, 0)).toBe(0);
  });
});
