import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { offlineInterceptor } from './offline.interceptor';
import { OFFLINE_HEADER, OfflineService } from './offline.service';

describe('Offline-Hinweis (#358)', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let offline: OfflineService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([offlineInterceptor])), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    offline = TestBed.inject(OfflineService);
    offline.deviceOffline.set(false);
  });

  it('zeigt den Hinweis bei Daten aus dem Speicher und blendet ihn bei frischen Daten aus', () => {
    http.get('/api/areas/1').subscribe();
    ctrl.expectOne('/api/areas/1').flush({}, { headers: new HttpHeaders({ [OFFLINE_HEADER]: '1' }) });
    expect(offline.showBanner()).toBeTrue();

    http.get('/api/areas/2').subscribe();
    ctrl.expectOne('/api/areas/2').flush({});
    expect(offline.showBanner()).toBeFalse();
  });

  it('zeigt den Hinweis, wenn das Gerät offline geht, und versteckt ihn wieder', () => {
    window.dispatchEvent(new Event('offline'));
    expect(offline.showBanner()).toBeTrue();
    window.dispatchEvent(new Event('online'));
    expect(offline.showBanner()).toBeFalse();
  });
});
