import { computed } from '@angular/core';
import { TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { FavoritesService, LEGACY_STORAGE_KEY } from './favorites.service';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';
import { environment } from '../environments/environment';

/** Favoriten im Konto (#181). */
describe('FavoritesService', () => {
  const api = `${environment.apiUrl}/api/favorites/areas`;
  let service: FavoritesService;
  let http: HttpTestingController;
  let loggedIn: boolean;
  let token: string;
  let router: jasmine.SpyObj<Router>;
  let notify: jasmine.SpyObj<NotificationService>;

  beforeEach(() => {
    loggedIn = true;
    token = 'token-a';
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    router = jasmine.createSpyObj('Router', ['navigate']);
    notify = jasmine.createSpyObj('NotificationService', ['showError']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { isAuthenticated: () => loggedIn, getToken: () => token } },
        { provide: Router, useValue: router },
        { provide: NotificationService, useValue: notify }
      ]
    });
    service = TestBed.inject(FavoritesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lädt die Favoriten des angemeldeten Users', () => {
    expect(service.isFavorite(3)).toBeFalse();
    http.expectOne(api).flush([3, 5]);
    expect(service.isFavorite(3)).toBeTrue();
    expect(service.favoriteIds).toEqual([3, 5]);
  });

  it('setzt und entfernt einen Favoriten über die API', () => {
    service.isFavorite(1);
    http.expectOne(api).flush([]);

    service.toggle(7);
    expect(service.isFavorite(7)).toBeTrue();
    const put = http.expectOne(`${api}/7`);
    expect(put.request.method).toBe('PUT');
    put.flush(null);

    service.toggle(7);
    expect(service.isFavorite(7)).toBeFalse();
    expect(http.expectOne(`${api}/7`).request.method).toBe('DELETE');
  });

  it('setzt die Anzeige zurück, wenn das Speichern fehlschlägt', () => {
    service.isFavorite(1);
    http.expectOne(api).flush([]);
    service.toggle(7);
    http.expectOne(`${api}/7`).flush(null, { status: 500, statusText: 'Fehler' });
    expect(service.isFavorite(7)).toBeFalse();
    expect(notify.showError).toHaveBeenCalled();
  });

  it('führt ohne Login zur Anmeldung und schickt nichts ab', () => {
    loggedIn = false;
    service.toggle(7);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(service.isFavorite(7)).toBeFalse();
  });

  it('vergisst die Favoriten beim Abmelden und lädt beim Benutzerwechsel neu', () => {
    service.isFavorite(1);
    http.expectOne(api).flush([1]);
    loggedIn = false;
    expect(service.isFavorite(1)).toBeFalse();
    loggedIn = true;
    token = 'token-b';
    service.isFavorite(1);
    http.expectOne(api).flush([]);
    expect(service.favoriteIds).toEqual([]);
  });

  it('ändert beim Zeichnen keine Signale – kein NG0600 nach Login oder Benutzerwechsel (#581)', fakeAsync(() => {
    // computed() verbietet Signal-Änderungen genauso wie ein Template beim Zeichnen
    const herz = computed(() => service.isFavorite(1));
    expect(() => herz()).not.toThrow();
    http.expectOne(api).flush([1]);
    flushMicrotasks();
    expect(service.isFavorite(1)).toBeTrue();

    token = 'token-b';
    const herzB = computed(() => service.isFavorite(1));
    expect(() => herzB()).not.toThrow();
    expect(herzB()).toBeFalse(); // Favoriten von A nie bei B anzeigen
    http.expectOne(api).flush([]);
    flushMicrotasks();
    expect(service.favoriteIds).toEqual([]);
  }));

  it('übernimmt alte Browser-Favoriten einmalig ins Konto', () => {
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify([2, 4]));
    service.isFavorite(1);
    http.expectOne(api).flush([2]);
    // 2 ist schon im Konto, nur 4 wird übertragen
    const put = http.expectOne(`${api}/4`);
    expect(put.request.method).toBe('PUT');
    put.flush(null);
    expect(service.favoriteIds.sort()).toEqual([2, 4]);
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).toBeNull();
  });
});
