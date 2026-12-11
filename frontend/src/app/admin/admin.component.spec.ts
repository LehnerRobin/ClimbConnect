import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { AdminComponent } from './admin.component';
import { Area, AreasService } from '../../services/areas.service';
import { of, throwError } from 'rxjs';
import { NotificationService } from '../../services/notification.service';

/**
 * Tests für das Gebiets-Formular der Admin-Seite.
 * Die Methoden werden direkt aufgerufen (ohne Template), damit nur die Logik geprüft wird.
 */
describe('AdminComponent – Gebiete', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;

  const sandwand: Area = { id: 3, name: 'Sandwand', location: 'Steyr', latitude: 47.8634, longitude: 13.8392 };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('behält beim Bearbeiten die Koordinaten des Gebiets', () => {
    component.startEditArea(sandwand);
    component.saveArea();

    const req = httpMock.expectOne(r => r.method === 'PUT' && r.url.endsWith('/api/areas/3'));
    expect(req.request.body.latitude).toBe(47.8634);
    expect(req.request.body.longitude).toBe(13.8392);
    req.flush(sandwand);

    // Nach dem Speichern wird die Liste neu geladen – diese Anfrage hier nur abräumen
    httpMock.match(r => r.method === 'GET');
    expect(TestBed.inject(NotificationService).message()).toBe('Gebiet aktualisiert.');
  });

  it('behält beim Bearbeiten die Erschließer und schickt Änderungen mit (#318)', () => {
    component.startEditArea({ ...sandwand, developedBy: 'Alpenverein Linz' });
    expect(component.areaForm.developedBy).toBe('Alpenverein Linz');
    component.areaForm.developedBy = '  Max Muster ';
    component.saveArea();

    const req = httpMock.expectOne(r => r.method === 'PUT' && r.url.endsWith('/api/areas/3'));
    expect(req.request.body.developedBy).toBe('Max Muster');
    req.flush(sandwand);
    httpMock.match(r => r.method === 'GET');
  });

  it('leeres Feld entfernt die Erschließer (#318)', () => {
    component.startEditArea({ ...sandwand, developedBy: 'Alpenverein Linz' });
    component.areaForm.developedBy = '   ';
    component.saveArea();

    const req = httpMock.expectOne(r => r.method === 'PUT' && r.url.endsWith('/api/areas/3'));
    expect(req.request.body.developedBy).toBeNull();
    req.flush(sandwand);
    httpMock.match(r => r.method === 'GET');
  });

  it('behält beim Bearbeiten die Ausrichtung des Sektors (#323)', () => {
    component.selectedAreaForSectors = sandwand;
    component.startEditSector({ id: 9, name: 'Hauptwand', orientationDegrees: 200 });
    expect(component.sectorForm.orientation).toBe(200);
    expect(component.customOrientation).toBeTrue();
    component.saveSector();

    const req = httpMock.expectOne(r => r.method === 'PUT' && r.url.endsWith('/api/sectors/9'));
    expect(req.request.body.orientationDegrees).toBe(200);
    req.flush({});
    httpMock.match(() => true);
  });

  it('leeres Gradfeld = keine Ausrichtung, ungültige wird abgelehnt (#323)', () => {
    component.selectedAreaForSectors = sandwand;
    component.startCreateSector();
    component.sectorForm.name = 'Neu';
    component.setOrientation('');
    expect(component.sectorForm.orientation).toBeNull();

    component.setOrientation(400);
    component.saveSector();
    expect(component.formError).toContain('0 bis 359');
    httpMock.expectNone(r => r.method === 'POST');
  });

  it('schickt neue Koordinaten beim Anlegen mit', () => {
    component.startCreateArea();
    component.areaForm.name = 'Neues Gebiet';
    component.areaForm.latitude = 48.1;
    component.areaForm.longitude = 14.2;
    component.saveArea();

    const req = httpMock.expectOne(r => r.method === 'POST' && r.url.endsWith('/api/areas'));
    expect(req.request.body.latitude).toBe(48.1);
    expect(req.request.body.longitude).toBe(14.2);
  });

  it('verlangt beide Koordinaten oder keine', () => {
    component.startCreateArea();
    component.areaForm.name = 'Neues Gebiet';
    component.areaForm.latitude = 48.1;
    component.saveArea();

    expect(component.formError).toContain('beide');
    httpMock.expectNone(r => r.method === 'POST');
  });

  it('lehnt Koordinaten außerhalb des gültigen Bereichs ab', () => {
    component.startCreateArea();
    component.areaForm.name = 'Neues Gebiet';
    component.areaForm.latitude = 95;
    component.areaForm.longitude = 14.2;
    component.saveArea();

    expect(component.formError).toContain('Breitengrad');
    httpMock.expectNone(r => r.method === 'POST');
  });
});

/** #315: Beispieldaten erst nach Vorschau und Bestätigung entfernen. */
describe('AdminComponent – Beispieldaten', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;
  const preview = {
    areas: 3, sectors: 7, routes: 35, progresses: 2, appointments: 1, feedback: 0, reports: 0,
    areaNames: ['Steinwandklamm'], keptAreaNames: ['Sandwand']
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('löscht nichts, wenn die Bestätigung abgebrochen wird', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.removeDemoData();

    httpMock.expectOne(r => r.method === 'GET' && r.url.endsWith('/api/admin/demo-data')).flush(preview);

    expect(window.confirm).toHaveBeenCalled();
    httpMock.expectNone(r => r.method === 'DELETE');
    expect(component.demoBusy).toBeFalse();
  });

  it('zeigt die Folgen in der Rückfrage und löscht nach Bestätigung', () => {
    const confirm = spyOn(window, 'confirm').and.returnValue(true);
    component.removeDemoData();

    httpMock.expectOne(r => r.method === 'GET' && r.url.endsWith('/api/admin/demo-data')).flush(preview);
    expect(confirm.calls.mostRecent().args[0]).toContain('2 Begehungen');
    expect(confirm.calls.mostRecent().args[0]).toContain('Sandwand');

    httpMock.expectOne(r => r.method === 'DELETE' && r.url.endsWith('/api/admin/demo-data')).flush(preview);
    httpMock.match(r => r.method === 'GET');
    expect(component.successMsg).toContain('35 Routen');
  });
});

describe('AdminComponent – Hinweis Mailversand (#427)', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('zeigt bei Störung (HTTP 503) den roten Hinweis mit verständlichem Grund', () => {
    component.loadMailHealth();
    httpMock.expectOne(r => r.url.endsWith('/api/health/mail')).flush(
      { status: 'gestört', grund: 'kein_schluessel', geprueftUm: '2026-12-10T12:00:00Z' },
      { status: 503, statusText: 'Service Unavailable' });

    expect(component.mailHinweis?.art).toBe('gestört');
    expect(component.mailHinweis?.text).toContain('neue Konten können ihre E-Mail nicht bestätigen');
    expect(component.mailHinweis?.text).toContain('kein Brevo-Schlüssel');
  });

  it('zeigt bei der 80-Tage-Warnung einen gelben Hinweis', () => {
    component.loadMailHealth();
    httpMock.expectOne(r => r.url.endsWith('/api/health/mail')).flush(
      { status: 'warnung', grund: 'schluessel_laeuft_bald_ab', geprueftUm: '2026-12-10T12:00:00Z' });

    expect(component.mailHinweis?.art).toBe('warnung');
    expect(component.mailHinweis?.text).toContain('80 Tagen');
  });

  it('zeigt keinen Hinweis, wenn alles ok ist', () => {
    component.loadMailHealth();
    httpMock.expectOne(r => r.url.endsWith('/api/health/mail')).flush(
      { status: 'ok', grund: null, geprueftUm: '2026-12-10T12:00:00Z' });

    expect(component.mailHinweis).toBeNull();
  });

  it('zeigt keinen Hinweis, wenn die Abfrage selbst scheitert', () => {
    component.loadMailHealth();
    httpMock.expectOne(r => r.url.endsWith('/api/health/mail')).flush('weg', { status: 500, statusText: 'Server Error' });

    expect(component.mailHinweis).toBeNull();
  });
});

describe('AdminComponent – Stil im Routen-Formular (#461)', () => {
  let component: AdminComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    component = TestBed.createComponent(AdminComponent).componentInstance;
  });

  it('zeigt einen Stil, der nicht in der festen Liste steht, und behält ihn', () => {
    component.startEditRoute({ id: 1, name: 'Fingerkante', grade: '6c', style: 'Vorstieg' } as any);

    expect(component.routeForm.style).toBe('Vorstieg');
    expect(component.styleOptions).toContain('Vorstieg');
  });

  it('nimmt Stile aus der Datenbank ohne Doppelte dazu', () => {
    component.knownStyles = ['Toprope', 'sport', 'Vorstieg'];

    const options = component.styleOptions;

    expect(options).toContain('Toprope');
    expect(options.filter(s => s.toLowerCase() === 'sport').length).toBe(1);
  });

  it('lässt eine Route ohne Stil ohne Stil', () => {
    component.startEditRoute({ id: 2, name: 'Ohne', grade: '5a' } as any);

    expect(component.routeForm.style).toBe('');
  });
});

describe('AdminComponent – Rückmeldung beim Speichern (#462)', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;
  let notifications: NotificationService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    notifications = TestBed.inject(NotificationService);
  });

  it('zeigt Erfolg als grünen Hinweis und schließt das Formular', () => {
    component.startEditArea({ id: 3, name: 'Sandwand' });
    component.saveArea();
    httpMock.expectOne(r => r.method === 'PUT').flush({});

    expect(notifications.kind()).toBe('success');
    expect(notifications.message()).toBe('Gebiet aktualisiert.');
    expect(component.showAreaForm).toBeFalse();
    expect(component.saving).toBeFalse();
  });

  it('lässt das Formular bei einem Fehler offen und zeigt den Fehler dort', () => {
    component.startEditArea({ id: 3, name: 'Sandwand' });
    component.saveArea();
    httpMock.expectOne(r => r.method === 'PUT').flush({ error: 'Name schon vergeben.' }, { status: 409, statusText: 'Conflict' });

    expect(component.showAreaForm).toBeTrue();
    expect(component.formError).toBe('Name schon vergeben.');
    expect(notifications.kind()).toBe('error');
    expect(component.saving).toBeFalse();
  });

  it('sperrt Speichern, solange die Antwort fehlt (kein Doppelklick)', () => {
    component.startEditArea({ id: 3, name: 'Sandwand' });
    component.saveArea();
    component.saveArea();

    expect(component.saving).toBeTrue();
    expect(httpMock.match(r => r.method === 'PUT').length).toBe(1);
  });

  it('meldet fehlende Pflichtfelder beim Formular', () => {
    component.startCreateRoute();
    component.saveRoute();

    expect(component.formError).toBe('Name ist erforderlich.');
  });
});

describe('AdminComponent – Gebietsliste (#463)', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('lädt die Übersicht und filtert nach Suche und „nur unvollständige“', () => {
    component.loadAreas();
    httpMock.expectOne(r => r.url.endsWith('/api/admin/areas/overview')).flush([
      { id: 1, name: 'Sandwand', location: 'Kirchdorf', sectorCount: 2, routeCount: 9, missing: [] },
      { id: 2, name: 'Steinwandklamm', location: 'Gaming', sectorCount: 0, routeCount: 0, missing: ['sectors'] }
    ]);

    expect(component.visibleOverview.length).toBe(2);
    expect(component.incompleteCount).toBe(1);
    component.onlyIncomplete = true;
    expect(component.visibleOverview.map(a => a.id)).toEqual([2]);
    component.onlyIncomplete = false;
    component.areaSearch = 'sand';
    expect(component.visibleOverview.map(a => a.id)).toEqual([1]);
  });

  it('springt mit „Sektoren →“ in den Reiter Sektoren mit diesem Gebiet', () => {
    component.areas = [{ id: 1, name: 'Sandwand' }];

    component.showSectorsOf(1);

    expect(component.activeTab).toBe('sectors');
    expect(component.selectedAreaForSectors?.id).toBe(1);
  });
});

describe('AdminComponent – Auswahl gilt für alle Reiter (#464)', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;
  let navigate: jasmine.Spy;
  const areas = [{ id: 1, name: 'Sandwand' }, { id: 3, name: 'Dürnsteiner Wand' }];

  async function setup(query: Record<string, string> = {}) {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } }]
    }).compileComponents();
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  }

  it('übernimmt das in „Sektoren“ gewählte Gebiet in „Routen“', async () => {
    await setup();
    component.areas = areas;
    component.setTab('sectors');
    component.pickArea(areas[0]);

    component.setTab('routes');

    expect(component.selectedAreaForRoutes?.id).toBe(1);
    expect(navigate).toHaveBeenCalledWith([], jasmine.objectContaining({
      queryParams: { tab: 'routes', area: 1, sector: null }, replaceUrl: true }));
  });

  it('stellt Gebiet und Sektor aus der Adresse wieder her und lädt die Routen', async () => {
    await setup({ tab: 'routes', area: '3', sector: '5' });
    spyOn(TestBed.inject(AreasService), 'getAreas').and.returnValue(of(areas));
    component.ngOnInit();

    expect(component.activeTab).toBe('routes');
    expect(component.selectedAreaForRoutes?.id).toBe(3);
    httpMock.expectOne(r => r.url.endsWith('/api/areas/3/sectors')).flush([{ id: 5, name: 'Sonnenseite' }, { id: 6, name: 'Schattenwand' }]);
    expect(component.selectedSectorForRoutes?.id).toBe(5);
    expect(httpMock.match(r => r.url.includes('/api/sectors/5/routes')).length).toBe(1);
  });

  it('springt aus der Sektorliste mit „Routen →“ direkt zu den Routen des Sektors', async () => {
    await setup();
    component.areas = areas;
    component.currentAreaId = 3;

    component.jumpToSector({ id: 6, name: 'Schattenwand' } as any, 'routes');

    expect(component.activeTab).toBe('routes');
    expect(component.currentSectorId).toBe(6);
    httpMock.expectOne(r => r.url.endsWith('/api/areas/3/sectors')).flush([{ id: 6, name: 'Schattenwand' }]);
    expect(component.selectedSectorForRoutes?.id).toBe(6);
  });

  it('ignoriert ungültige Werte in der Adresse', async () => {
    await setup({ area: 'abc', sector: '-2' });
    component.ngOnInit();
    expect(component.currentAreaId).toBeNull();
    expect(component.currentSectorId).toBeNull();
  });
});

describe('AdminComponent – direkt bearbeiten von der Gebietsseite (#465)', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;
  const areas = [{ id: 1, name: 'Sandwand' }, { id: 3, name: 'Dürnsteiner Wand' }];

  async function setup(query: Record<string, string>) {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } }]
    }).compileComponents();
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    spyOn(TestBed.inject(AreasService), 'getAreas').and.returnValue(of(areas));
    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  }

  it('öffnet mit ?tab=areas&edit=3 das Formular dieses Gebiets', async () => {
    await setup({ tab: 'areas', edit: '3' });
    component.ngOnInit();

    expect(component.showAreaForm).toBeTrue();
    expect(component.editingArea?.id).toBe(3);
  });

  it('öffnet mit ?tab=sectors&area=3&edit=6 das Formular dieses Sektors', async () => {
    await setup({ tab: 'sectors', area: '3', edit: '6' });
    component.ngOnInit();
    httpMock.expectOne(r => r.url.endsWith('/api/areas/3/sectors')).flush([{ id: 5, name: 'Sonnenseite' }, { id: 6, name: 'Schattenwand' }]);

    expect(component.showSectorForm).toBeTrue();
    expect(component.editingSector?.id).toBe(6);
  });

  it('öffnet nichts für eine unbekannte Id', async () => {
    await setup({ tab: 'areas', edit: '99' });
    component.ngOnInit();

    expect(component.showAreaForm).toBeFalse();
  });
});

describe('AdminComponent – Zähler an den Reitern (#466)', () => {
  let component: AdminComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    component = TestBed.createComponent(AdminComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('zählt ungelesenes Feedback und offene Pinnwand-Fälle', () => {
    component.loadCounts();
    httpMock.expectOne(r => r.url.endsWith('/api/feedback')).flush([{ id: 1, isRead: false }, { id: 2, isRead: true }, { id: 3, isRead: false }]);
    httpMock.expectOne(r => r.url.endsWith('/api/moderation/cases')).flush([{ id: 7 }]);

    expect(component.unreadFeedback).toBe(2);
    expect(component.openCases).toBe(1);
  });

  it('blendet die Zähler bei einem Fehler aus', () => {
    component.loadCounts();
    httpMock.expectOne(r => r.url.endsWith('/api/feedback')).flush('x', { status: 500, statusText: 'Server Error' });
    httpMock.expectOne(r => r.url.endsWith('/api/moderation/cases')).flush('x', { status: 500, statusText: 'Server Error' });

    expect(component.unreadFeedback).toBe(0);
    expect(component.openCases).toBe(0);
  });
});

describe('AdminComponent – Koordinaten einfügen (#467)', () => {
  let component: AdminComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    component = TestBed.createComponent(AdminComponent).componentInstance;
    component.startCreateArea();
  });

  it('übernimmt eingefügte Koordinaten aus Google Maps', () => {
    component.applyCoordinatePaste('47.8634, 13.8392');

    expect(component.areaForm.latitude).toBe(47.8634);
    expect(component.areaForm.longitude).toBe(13.8392);
    expect(component.coordinatePasteError).toBe('');
    expect(component.coordinatesInAustria).toBeTrue();
  });

  it('meldet unlesbaren Text und lässt die Felder unverändert', () => {
    component.applyCoordinatePaste('Sandwand');

    expect(component.areaForm.latitude).toBeNull();
    expect(component.coordinatePasteError).toContain('Nicht erkannt');
  });

  it('warnt bei vertauschten Koordinaten, Speichern bleibt möglich', () => {
    component.applyCoordinatePaste('13.8392, 47.8634');

    expect(component.coordinatesInAustria).toBeFalse();
  });
});

describe('AdminComponent – Gebietsbild hochladen (#468)', () => {
  let component: AdminComponent;
  let areas: AreasService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    component = TestBed.createComponent(AdminComponent).componentInstance;
    areas = TestBed.inject(AreasService);
    component.startEditArea({ id: 3, name: 'Sandwand', imageUrl: 'https://alt.at/bild.jpg' });
  });

  function fileEvent(): Event {
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'wand.jpg', { type: 'image/jpeg' })] });
    return { target: input } as unknown as Event;
  }

  it('trägt das hochgeladene Foto im Formular ein', () => {
    spyOn(areas, 'uploadImage').and.returnValue(of({ url: '/uploads/neu.jpg' }));

    component.uploadAreaImage(fileEvent());

    expect(component.areaForm.imageUrl).toBe('/uploads/neu.jpg');
    expect(component.areaImageUploading).toBeFalse();
  });

  it('meldet einen Fehler beim Hochladen beim Formular', () => {
    spyOn(areas, 'uploadImage').and.returnValue(throwError(() => ({ status: 400, error: { error: 'Nur JPG, PNG, WebP und GIF sind erlaubt.' } })));

    component.uploadAreaImage(fileEvent());

    expect(component.areaForm.imageUrl).toBe('https://alt.at/bild.jpg');
    expect(component.formError).toBeTruthy();
  });

  it('entfernt das Bild', () => {
    component.removeAreaImage();
    expect(component.areaForm.imageUrl).toBe('');
  });
});

describe('AdminComponent – Übersicht als Start (#327)', () => {
  it('öffnet ohne ?tab= die Übersicht', async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    const fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.activeTab).toBe('overview');
    expect(fixture.nativeElement.querySelector('app-admin-overview')).toBeTruthy();
  });
});
