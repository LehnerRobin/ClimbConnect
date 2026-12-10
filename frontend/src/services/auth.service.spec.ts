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

/** Anmeldung mit dem Server abgleichen (#442). */
describe('AuthService – refreshSession', () => {
  const api = `${environment.apiUrl}/api/auth`;
  let service: AuthService;
  let http: HttpTestingController;

  /** Unsigniertes Test-Token – das Frontend liest nur den Inhalt. */
  function fakeJwt(role: string): string {
    const payload = btoa(JSON.stringify({ role, exp: Math.floor(Date.now() / 1000) + 3600, sub: '7' }))
      .replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    return `x.${payload}.y`;
  }

  beforeEach(() => {
    localStorage.removeItem('token');
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { http.verify(); localStorage.removeItem('token'); });

  it('ohne Anmeldung wird nichts abgefragt', () => {
    service.refreshSession();
    http.expectNone(`${api}/refresh`);
  });

  it('neu vergebene Admin-Rolle wird sofort übernommen', () => {
    localStorage.setItem('token', fakeJwt('user'));
    service.refreshSession();
    http.expectOne(`${api}/refresh`).flush({ token: fakeJwt('admin'), role: 'admin' });
    expect(service.hasRole('admin')).toBeTrue();
  });

  it('gleiche Rolle: altes Token bleibt (Anmeldung wird nicht verlängert)', () => {
    const old = fakeJwt('user');
    localStorage.setItem('token', old);
    service.refreshSession();
    http.expectOne(`${api}/refresh`).flush({ token: fakeJwt('user') + 'neu', role: 'user' });
    expect(localStorage.getItem('token')).toBe(old);
  });

  it('ungültige Anmeldung (401) meldet ab', () => {
    localStorage.setItem('token', fakeJwt('admin'));
    service.refreshSession();
    http.expectOne(`${api}/refresh`).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('offline (Status 0) bleibt angemeldet', () => {
    localStorage.setItem('token', fakeJwt('user'));
    service.refreshSession();
    http.expectOne(`${api}/refresh`).error(new ProgressEvent('error'));
    expect(service.isAuthenticated()).toBeTrue();
  });
});
