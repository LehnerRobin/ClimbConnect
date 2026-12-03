import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AdminReportsComponent } from './admin-reports.component';
import { AdminReport } from '../../../services/admin.service';
import { environment } from '../../../environments/environment';
import { PendingReportsService } from '../../../services/pending-reports.service';

/** Admin: Safety-Reports prüfen (#224). */
describe('AdminReportsComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<AdminReportsComponent>;
  let component: AdminReportsComponent;
  const api = `${environment.apiUrl}/api`;

  const report = (id: number, status: AdminReport['status'], target: AdminReport['target']): AdminReport => ({
    id, userId: 2, text: `Report ${id}`, severity: 'Low', status, createdAtUtc: '2026-12-01T10:00:00Z',
    user: { id: 2, username: 'kletterer' }, target
  });
  const areaTarget  = { type: 'area' as const,  id: 7, name: 'Traunstein', areaId: 7, path: 'Traunstein' };
  const routeTarget = { type: 'route' as const, id: 3, name: 'Kante', areaId: 7, path: 'Traunstein › Wand › Kante' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminReportsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    http      = TestBed.inject(HttpTestingController);
    fixture   = TestBed.createComponent(AdminReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne(`${api}/reports`).flush([
      report(1, 'Pending', areaTarget),
      report(2, 'Approved', routeTarget),
      report(3, 'Rejected', areaTarget)
    ]);
  });

  afterEach(() => http.verify());

  it('zeigt zuerst die wartenden Reports und zählt pro Status', () => {
    expect(component.visible.map(r => r.id)).toEqual([1]);
    expect(component.count('Approved')).toBe(1);
    expect(component.count('all')).toBe(3);

    component.filter = 'all';
    expect(component.visible.length).toBe(3);
  });

  it('gibt einen Report frei und lädt die Liste neu', () => {
    component.setStatus(component.reports[0], 'Approved');

    const req = http.expectOne(`${api}/reports/1/status`);
    expect(req.request.body).toEqual({ status: 'Approved', note: null });
    req.flush({});
    http.expectOne(`${api}/reports`).flush([]);
  });

  it('schließt als behoben mit Notiz', () => {
    component.startResolve(component.reports[1]);
    component.resolveNote = 'Haken getauscht';
    component.setStatus(component.reports[1], 'Resolved', component.resolveNote);

    const req = http.expectOne(`${api}/reports/2/status`);
    expect(req.request.body).toEqual({ status: 'Resolved', note: 'Haken getauscht' });
    req.flush({});
    http.expectOne(`${api}/reports`).flush([]);
    expect(component.resolvingId).toBeNull();
  });

  it('speichert beim Anpassen das genaueste Ziel', () => {
    component.startEdit(component.reports[0]);
    http.expectOne(r => r.url.startsWith(`${api}/areas?`)).flush({ items: [], total: 0, page: 1, pageSize: 100 });
    http.expectOne(`${api}/areas/7/sectors`).flush([]);

    component.draft!.sectorId = 12;
    component.draft!.severity = 'High';
    component.saveEdit(component.reports[0]);

    const req = http.expectOne(`${api}/reports/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ text: 'Report 1', severity: 'High', sectorId: 12 });
    req.flush({});
    http.expectOne(`${api}/reports`).flush([]);
  });

  it('hält den Zähler wartender Reports aktuell (#320)', () => {
    const pending = TestBed.inject(PendingReportsService);
    expect(pending.count()).toBe(1);

    component.setStatus(component.reports[0], 'Approved');
    http.expectOne(`${api}/reports/1/status`).flush({});
    http.expectOne(`${api}/reports`).flush([report(1, 'Approved', areaTarget)]);
    expect(pending.count()).toBe(0);
  });
});
