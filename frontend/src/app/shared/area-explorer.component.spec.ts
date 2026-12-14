import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AreasService } from '../../services/areas.service';
import { AreaExplorerComponent, ExplorerSector, MOVE_MS } from './area-explorer.component';

function sector(id: number, name: string, extra: Partial<ExplorerSector> = {}): ExplorerSector {
  return { id, name, routes: [], topos: [], loadingRoutes: false, overview: null, ...extra };
}

describe('AreaExplorerComponent (#370)', () => {
  let fixture: ComponentFixture<AreaExplorerComponent>;
  let component: AreaExplorerComponent;
  let areas: jasmine.SpyObj<AreasService>;

  beforeEach(async () => {
    areas = jasmine.createSpyObj<AreasService>('AreasService', ['setSectorOverview']);
    areas.setSectorOverview.and.returnValue(of({ id: 1, name: 'x' }));
    await TestBed.configureTestingModule({
      imports: [AreaExplorerComponent],
      providers: [provideRouter([]), { provide: AreasService, useValue: areas }]
    }).compileComponents();
    fixture = TestBed.createComponent(AreaExplorerComponent);
    component = fixture.componentInstance;
    component.imageUrl = '/assets/home/gebiet-fels-wald.jpg';
    component.areaName = 'Testgebiet';
    component.sectors = [
      sector(1, 'Links', { routes: [{ id: 10, sectorId: 1, name: 'Eins', grade: '5a' }, { id: 11, sectorId: 1, name: 'Zwei', grade: '6b' }] }),
      sector(2, 'Mitte'),
      sector(3, 'Rechts')
    ];
    component.grades = [
      { french: '5a', uiaa: '5', american: '5.7' },
      { french: '6b', uiaa: '7', american: '5.10c' }
    ];
    fixture.detectChanges();
  });

  it('zeigt jeden Sektor als anklickbare Fläche mit Namensschild', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('.sector-shape').length).toBe(3);
    expect(Array.from(el.querySelectorAll('.pin-name')).map(p => p.textContent?.trim())).toEqual(['Links', 'Mitte', 'Rechts']);
  });

  it('listet alle Sektoren mit Nummer und Namen in der Legende (Handy, #498)', () => {
    const items = Array.from(fixture.nativeElement.querySelectorAll('.sector-legend .legend-btn')) as HTMLElement[];
    expect(items.map(b => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['1 Links', '2 Mitte', '3 Rechts']);
  });

  it('geht beim Antippen eines Legenden-Eintrags in den Sektor (#498)', () => {
    const items = fixture.nativeElement.querySelectorAll('.sector-legend .legend-btn');
    (items[1] as HTMLButtonElement).click();
    expect(component.phase).toBe('entering');
    expect(component.current).toBe(1);
  });

  it('hebt beim Drüberfahren hervor, zoomt leicht und fordert die Routen an', () => {
    const asked: string[] = [];
    component.needRoutes.subscribe(s => asked.push(s.name));
    component.hover(1);
    fixture.detectChanges();
    expect(asked).toEqual(['Mitte']);
    expect(component.camera.scale).toBeGreaterThan(1);
    expect(fixture.nativeElement.querySelector('.dim.on')).toBeTruthy();
    expect(component.summary(component.sectors[0])).toBe('2 Routen · 5a – 6b');
  });

  it('geht per Klick hinein, mit Pfeilen weiter und mit Esc zurück', fakeAsync(() => {
    component.enter(0);
    expect(component.phase).toBe('entering');
    tick(MOVE_MS);
    fixture.detectChanges();
    expect(component.phase).toBe('inside');
    expect(component.camera.scale).toBeGreaterThan(1);
    expect(fixture.nativeElement.querySelector('.route-panel .panel-title').textContent).toContain('Links');
    expect(fixture.nativeElement.querySelector('.walk-btn.left')).toBeNull();

    component.onKey(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    tick(MOVE_MS);
    fixture.detectChanges();
    expect(component.currentSector?.name).toBe('Mitte');
    expect(fixture.nativeElement.querySelector('.walk-btn.left')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.panel-empty')).toBeTruthy();

    component.onKey(new KeyboardEvent('keydown', { key: 'Escape' }));
    tick(MOVE_MS);
    expect(component.phase).toBe('overview');
    // Fokus springt zurück auf den Sektor, aus dem man kommt (nur leicht hervorgehoben)
    expect(component.hovered).toBe(1);
    expect(component.camera.scale).toBeLessThan(1.1);
  }));

  it('Enter auf einer Fläche geht hinein', fakeAsync(() => {
    component.onSectorKey(new KeyboardEvent('keydown', { key: 'Enter' }), 2);
    tick(MOVE_MS);
    expect(component.currentSector?.name).toBe('Rechts');
    expect(component.hasRight).toBeFalse();
  }));

  it('Admin zeichnet eine Fläche ein und speichert sie', () => {
    component.canEdit = true;
    component.startEditing();
    const stage = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }) };
    for (const [x, y] of [[20, 10], [80, 10], [50, 90]]) {
      component.addPoint({ clientX: x, clientY: y, currentTarget: stage } as unknown as MouseEvent);
    }
    expect(component.draft).toEqual([[0.1, 0.1], [0.4, 0.1], [0.25, 0.9]]);
    component.saveArea();
    expect(areas.setSectorOverview).toHaveBeenCalledWith(1, [[0.1, 0.1], [0.4, 0.1], [0.25, 0.9]], 0);
    expect(component.sectors[0].overview?.length).toBe(3);
  });

  it('Reihenfolge ändern schickt die Flächen mit, damit sie nicht gelöscht werden', () => {
    component.sectors[1].overview = [[0.4, 0.1], [0.6, 0.1], [0.5, 0.8]];
    component.startEditing();
    component.selectForEdit(1);
    component.move(-1);
    expect(component.sectors.map(s => s.name)).toEqual(['Mitte', 'Links', 'Rechts']);
    expect(areas.setSectorOverview).toHaveBeenCalledWith(2, [[0.4, 0.1], [0.6, 0.1], [0.5, 0.8]], 0);
    expect(areas.setSectorOverview).toHaveBeenCalledWith(1, null, 1);
  });
});
