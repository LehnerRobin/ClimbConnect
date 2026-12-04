import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TopoEditorComponent } from './topo-editor.component';
import { TopoImage } from '../../../services/topo.service';
import { ClimbingRoute } from '../../../services/areas.service';
import { environment } from '../../../environments/environment';

/** Admin: Topo-Editor (#308). Die Logik wird direkt aufgerufen, ohne echte Mausereignisse. */
describe('TopoEditorComponent', () => {
  let component: TopoEditorComponent;
  let http: HttpTestingController;
  const api = `${environment.apiUrl}/api`;

  const topo = (id: number, sortOrder: number, routes: TopoImage['routes'] = []): TopoImage =>
    ({ id, sectorId: 5, imageUrl: `/uploads/${id}.jpg`, title: null, sortOrder, routes });
  const kante: ClimbingRoute = { id: 11, sectorId: 5, name: 'Kante', grade: '6a' };
  const platte: ClimbingRoute = { id: 12, sectorId: 5, name: 'Platte', grade: '5b' };

  /** Sektor 5 mit zwei Wandfotos laden; auf Foto 1 ist die Kante schon eingezeichnet. */
  function loadSector(): void {
    component.selectSector(5);
    http.expectOne(r => r.url === `${api}/sectors/5/topos`).flush([
      topo(1, 0, [{ routeId: 11, number: 1, name: 'Kante', grade: '6a', communityGrade: null, points: [[0.2, 0.9], [0.3, 0.1]] }]),
      topo(2, 1)
    ]);
    http.expectOne(r => r.url.startsWith(`${api}/sectors/5/routes`)).flush([kante, platte]);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TopoEditorComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    component = TestBed.createComponent(TopoEditorComponent).componentInstance;
    http = TestBed.inject(HttpTestingController);
    loadSector();
  });

  afterEach(() => http.verify());

  it('wählt das erste Wandfoto und kennt die Lage jeder Route', () => {
    expect(component.topoId).toBe(1);
    expect(component.numberOnTopo(11)).toBe(1);
    expect(component.topoOfRoute(12)).toBeUndefined();
  });

  it('lädt die vorhandene Linie zum Bearbeiten und zeigt die anderen nicht doppelt', () => {
    component.startEditing(kante);
    expect(component.points).toEqual([[0.2, 0.9], [0.3, 0.1]]);
    expect(component.otherLines.length).toBe(0);
    expect(component.dirty).toBeFalse();
  });

  it('hängt Punkte an, entfernt den letzten und zeichnet neu', () => {
    component.startEditing(platte);
    component.addPoint([0.5, 0.95]);
    component.addPoint([0.55, 0.6]);
    component.addPoint([0.6, 0.1]);
    expect(component.points.length).toBe(3);

    component.undo();
    expect(component.points).toEqual([[0.5, 0.95], [0.55, 0.6]]);

    component.removePoint(0);
    expect(component.points).toEqual([[0.55, 0.6]]);
    expect(component.canSave).toBeFalse();          // eine Linie braucht 2 Punkte

    component.redraw();
    expect(component.points).toEqual([]);
  });

  it('ohne gewählte Route werden keine Punkte gesetzt', () => {
    component.addPoint([0.5, 0.5]);
    expect(component.points).toEqual([]);
  });

  it('verschiebt einen Punkt', () => {
    component.startEditing(kante);
    component.movePoint(1, [0.35, 0.12]);
    expect(component.points[1]).toEqual([0.35, 0.12]);
    expect(component.dirty).toBeTrue();
  });

  it('speichert die Linie auf dem gewählten Foto und lädt neu', () => {
    component.startEditing(platte);
    component.addPoint([0.5, 0.95]);
    component.addPoint([0.6, 0.1]);
    component.save();

    const req = http.expectOne(`${api}/routes/12/topo-line`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ topoImageId: 1, points: [[0.5, 0.95], [0.6, 0.1]] });
    req.flush({});

    http.expectOne(r => r.url === `${api}/sectors/5/topos`).flush([topo(1, 0), topo(2, 1)]);
    http.expectOne(r => r.url.startsWith(`${api}/sectors/5/routes`)).flush([kante, platte]);
    expect(component.editing).toBeFalse();
    expect(component.message).toBe('Linie gespeichert.');
  });

  it('übernimmt eingefügte KI-Punkte und meldet Fehler', () => {
    component.startEditing(platte);
    component.jsonText = '[[0.4, 0.9], [0.45, 0.1]]';
    component.applyJson();
    expect(component.points).toEqual([[0.4, 0.9], [0.45, 0.1]]);

    component.jsonText = '[[0.4, 2]]';
    component.applyJson();
    expect(component.error).toContain('2 bis 100');
  });

  it('legt im schnellen Ablauf zuerst die Route an und speichert dann die Linie', () => {
    component.startNewRoute();
    component.addPoint([0.7, 0.9]);
    component.addPoint([0.72, 0.2]);
    expect(component.canSave).toBeFalse();          // Name und Grad fehlen noch
    component.newRoute!.name = 'Neue Linie';
    component.newRoute!.grade = '6b';
    component.save();

    const create = http.expectOne(`${api}/sectors/5/routes`);
    expect(create.request.body).toEqual({ name: 'Neue Linie', grade: '6b', lengthMeters: null, style: null });
    create.flush({ id: 99, sectorId: 5, name: 'Neue Linie', grade: '6b' });

    const line = http.expectOne(`${api}/routes/99/topo-line`);
    expect(line.request.body.topoImageId).toBe(1);
    line.flush({});
    http.expectOne(r => r.url === `${api}/sectors/5/topos`).flush([topo(1, 0), topo(2, 1)]);
    http.expectOne(r => r.url.startsWith(`${api}/sectors/5/routes`)).flush([kante, platte]);
    expect(component.message).toContain('Neue Linie');
  });

  it('nummeriert die Reihenfolge beim Verschieben neu', () => {
    component.moveTopo(component.topos[1], -1);
    const reqs = http.match(r => r.method === 'PUT' && r.url.startsWith(`${api}/topos/`));
    expect(reqs.map(r => [r.request.url.split('/').pop(), r.request.body.sortOrder]))
      .toEqual([['2', 0], ['1', 1]]);
    reqs.forEach(r => r.flush({}));
    http.expectOne(r => r.url === `${api}/sectors/5/topos`).flush([topo(2, 0), topo(1, 1)]);
    http.expectOne(r => r.url.startsWith(`${api}/sectors/5/routes`)).flush([kante, platte]);
  });

  it('löscht ein Wandfoto nur nach Rückfrage', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.deleteTopo(component.topos[0]);
    http.expectNone(r => r.method === 'DELETE');
  });

  it('erklärt nicht lesbare iPhone-Fotos (HEIC) beim Upload', async () => {
    const heic = new File(['ftypheic'], 'IMG_0001.HEIC', { type: '' });
    component.uploadPhoto({ target: { files: [heic], value: '' } } as unknown as Event);
    // Die Bildvorbereitung läuft asynchron und dauert auf langsamen Rechnern (CI) unterschiedlich
    // lange – daher warten, bis der Fehler da ist (höchstens 3 s), statt einer festen Zeit
    for (let waited = 0; !component.error && waited < 3000; waited += 25) {
      await new Promise(r => setTimeout(r, 25));
    }
    expect(component.error).toContain('HEIC');
    expect(component.uploading).toBeFalse();
  });
});
