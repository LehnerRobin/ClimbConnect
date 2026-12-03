import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { PendingReportsService } from './pending-reports.service';

describe('PendingReportsService', () => {
  let service: PendingReportsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PendingReportsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('übernimmt die Anzahl vom Backend', () => {
    service.refresh();
    httpMock.expectOne(r => r.url.endsWith('/api/reports/pending-count')).flush({ count: 3 });
    expect(service.count()).toBe(3);
  });

  it('zeigt bei einem Fehler keinen Zähler', () => {
    service.count.set(5);
    service.refresh();
    httpMock.expectOne(r => r.url.endsWith('/api/reports/pending-count'))
      .flush('kaputt', { status: 500, statusText: 'Server Error' });
    expect(service.count()).toBe(0);
  });
});
