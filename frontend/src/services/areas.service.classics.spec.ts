import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AreasService } from './areas.service';
import { environment } from '../environments/environment';

/** Klassiker eines Gebiets (#325). */
describe('AreasService – Klassiker', () => {
  it('fragt die Klassiker in der Skala des Users ab', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(AreasService);
    const http = TestBed.inject(HttpTestingController);
    let names: string[] = [];

    service.getAreaClassics(3, 'uiaa').subscribe(c => names = c.map(x => x.name));
    http.expectOne(`${environment.apiUrl}/api/areas/3/classics?scale=uiaa`).flush([{ id: 1, name: 'Kante' }]);

    expect(names).toEqual(['Kante']);
    http.verify();
  });
});
