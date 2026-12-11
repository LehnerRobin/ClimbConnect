import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminService } from './admin.service';
import { SKIP_ERROR_TOAST } from '../app/interceptors/error.interceptor';
import { environment } from '../environments/environment';

/** AdminService – Kennzahlen (#327). */
describe('AdminService', () => {
  let service: AdminService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AdminService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lädt die Kennzahlen ohne globalen Fehler-Toast', () => {
    let users = 0;
    service.getStats().subscribe(s => users = s.totals.users);

    const req = http.expectOne(`${environment.apiUrl}/api/admin/stats`);
    expect(req.request.method).toBe('GET');
    expect(req.request.context.get(SKIP_ERROR_TOAST)).toBeTrue();
    req.flush({ totals: { users: 4 } });

    expect(users).toBe(4);
  });
});
