import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SimpleChange } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SafetyReportsComponent } from './safety-reports.component';
import { AuthService } from '../../services/auth.service';
import { SafetyReport } from '../../services/areas.service';
import { environment } from '../../environments/environment';

/** Sicherheitsmeldungen (#224): Ziel der Meldung, Anzeige von Warnungen und eigenen wartenden Meldungen. */
describe('SafetyReportsComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<SafetyReportsComponent>;
  let component: SafetyReportsComponent;
  const api = `${environment.apiUrl}/api`;

  const approved: SafetyReport = {
    id: 1, text: 'Steinschlag', severity: 'High', status: 'Approved',
    target: { type: 'area', id: 7, name: 'Traunstein', areaId: 7, path: 'Traunstein' }
  };
  const pendingOwn: SafetyReport = {
    id: 2, text: 'Haken locker', severity: 'Low', status: 'Pending', isOwn: true,
    target: { type: 'route', id: 3, name: 'Kante', areaId: 7, path: 'Traunstein › Wand › Kante' }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SafetyReportsComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => true } }
      ]
    });
    http      = TestBed.inject(HttpTestingController);
    fixture   = TestBed.createComponent(SafetyReportsComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => http.verify());

  /** Setzt die Inputs und löst das Laden aus wie Angular es tun würde. */
  function init(inputs: { areaId?: number; routeId?: number }): void {
    Object.assign(component, inputs);
    const changes: Record<string, SimpleChange> = {};
    for (const key of Object.keys(inputs)) changes[key] = new SimpleChange(undefined, (inputs as Record<string, number>)[key], true);
    component.ngOnChanges(changes);
  }

  it('trennt freigegebene Warnungen und eigene wartende Meldungen', () => {
    init({ routeId: 3 });
    http.expectOne(`${api}/routes/3/reports`).flush([approved, pendingOwn]);

    expect(component.warnings.map(r => r.id)).toEqual([1]);
    expect(component.pending.map(r => r.id)).toEqual([2]);
  });

  it('nennt das Ziel nur, wenn es nicht die aktuelle Seite ist', () => {
    init({ routeId: 3 });
    http.expectOne(`${api}/routes/3/reports`).flush([]);

    expect(component.targetLabel(approved)).toBe('Ganzes Gebiet Traunstein');
    expect(component.targetLabel(pendingOwn)).toBeNull();
  });

  it('meldet auf der Gebietsseite wahlweise an einen Sektor', () => {
    init({ areaId: 7 });
    http.expectOne(`${api}/areas/7/reports`).flush([]);

    component.target = '12';
    component.text = '  Wespennest  ';
    component.severity = 'Medium';
    component.submit();

    const req = http.expectOne(`${api}/reports`);
    expect(req.request.body).toEqual({ sectorId: 12, text: 'Wespennest', severity: 'Medium', photoUrl: null });
    req.flush({ id: 9 });

    // Danach Bestätigung und neu laden (eigene Meldung erscheint als „Wird geprüft")
    expect(component.sent).toBeTrue();
    http.expectOne(`${api}/areas/7/reports`).flush([]);
  });

  it('meldet ohne Auswahl an das ganze Gebiet bzw. an die Route', () => {
    init({ areaId: 7 });
    http.expectOne(`${api}/areas/7/reports`).flush([]);
    expect(component.buildTarget()).toEqual({ areaId: 7 });

    const other = TestBed.createComponent(SafetyReportsComponent).componentInstance;
    other.routeId = 3;
    expect(other.buildTarget()).toEqual({ routeId: 3 });
  });
});
