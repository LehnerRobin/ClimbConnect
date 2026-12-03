import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, needsConfirmation } from './auth.service';
import { SKIP_FORBIDDEN_REDIRECT } from '../app/interceptors/error.interceptor';
import { environment } from '../environments/environment';

/** Registrierung mit E-Mail-Bestätigung (#243). */
describe('AuthService – E-Mail-Bestätigung', () => {
  const api = `${environment.apiUrl}/api/auth`;
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem('token');
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { http.verify(); localStorage.removeItem('token'); });

  it('meldet nach der Registrierung nicht an, solange die Bestätigung aussteht', () => {
    let result: unknown;
    service.register({ username: 'neu', email: 'a@b.at', password: '12345678' }).subscribe(r => result = r);
    http.expectOne(`${api}/register`).flush({ confirmationRequired: true, email: 'a@b.at', emailSent: true });
    expect(needsConfirmation(result as never)).toBeTrue();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('meldet nach dem Bestätigen an', () => {
    service.confirmEmail('abc').subscribe();
    const req = http.expectOne(`${api}/confirm-email`);
    expect(req.request.body).toEqual({ token: 'abc' });
    req.flush({ token: 'jwt', id: 1, username: 'neu', email: 'a@b.at', role: 'user' });
    expect(localStorage.getItem('token')).toBe('jwt');
  });

  it('leitet beim Login mit unbestätigter Adresse nicht auf /forbidden um', () => {
    service.login('a@b.at', 'x').subscribe({ error: () => {} });
    const req = http.expectOne(`${api}/login`);
    expect(req.request.context.get(SKIP_FORBIDDEN_REDIRECT)).toBeTrue();
    req.flush({ code: 'email_not_confirmed' }, { status: 403, statusText: 'Forbidden' });
  });
});
