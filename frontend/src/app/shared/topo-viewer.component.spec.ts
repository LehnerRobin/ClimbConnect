import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TopoImage, TopoRoute } from '../../services/topo.service';
import { TopoViewerComponent, isStartCrowded, toCanvas } from './topo-viewer.component';

/** Kleine Hilfsfunktion für Test-Routen. */
function route(routeId: number, number: number, points: [number, number][], grade = '6a'): TopoRoute {
  return { routeId, number, name: `Route ${routeId}`, grade, communityGrade: '6a+', points };
}

const left = route(1, 1, [[0.1, 0.9], [0.15, 0.5], [0.2, 0.1]]);
const right = route(2, 2, [[0.7, 0.9], [0.7, 0.1]], '7a');
const secondPhoto = route(3, 1, [[0.5, 0.8], [0.5, 0.2]]);

const topos: TopoImage[] = [
  { id: 10, sectorId: 1, imageUrl: '/uploads/a.jpg', title: 'links', sortOrder: 0, routes: [left, right] },
  { id: 11, sectorId: 1, imageUrl: '/uploads/b.jpg', title: 'rechts', sortOrder: 1, routes: [secondPhoto] }
];

describe('TopoViewer – Geometrie', () => {
  it('rechnet relative Punkte in SVG-Einheiten um', () => {
    expect(toCanvas([0, 0], 1000, 600)).toEqual({ x: 0, y: 0 });
    expect(toCanvas([0.5, 0.25], 1000, 600)).toEqual({ x: 500, y: 150 });
    expect(toCanvas([1, 1], 1000, 600)).toEqual({ x: 1000, y: 600 });
  });

  it('erkennt Einstiege, die zu nah beieinander liegen', () => {
    const near = route(4, 3, [[0.12, 0.88], [0.2, 0.2]]);
    expect(isStartCrowded(left, [left, near, right])).toBeTrue();
    expect(isStartCrowded(right, [left, near, right])).toBeFalse();
  });
});

describe('TopoViewerComponent', () => {
  let fixture: ComponentFixture<TopoViewerComponent>;
  let viewer: TopoViewerComponent;

  /** Eingaben setzen wie ein Eltern-Template und neu zeichnen. */
  function setInputs(inputs: Record<string, unknown>): void {
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopoViewerComponent],
      providers: [provideRouter([])]
    }).compileComponents();
    fixture = TestBed.createComponent(TopoViewerComponent);
    viewer = fixture.componentInstance;
    setInputs({ topos });
  });

  it('zeichnet alle Linien des ersten Wandfotos', () => {
    const lines = fixture.nativeElement.querySelectorAll('g.route');
    expect(lines.length).toBe(2);
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('/uploads/a.jpg');
  });

  it('hebt eine angetippte Route hervor und macht die anderen blass', () => {
    viewer.select(right);
    fixture.detectChanges();
    expect(viewer.activeRouteId).toBe(2);
    expect(viewer.isDimmed(left)).toBeTrue();
    expect(viewer.isDimmed(right)).toBeFalse();
    // Hervorgehobene Route wird zuletzt gezeichnet, damit sie oben liegt
    expect(viewer.drawOrder.map(r => r.routeId)).toEqual([1, 2]);
    viewer.select(left);
    expect(viewer.drawOrder.map(r => r.routeId)).toEqual([2, 1]);
  });

  it('hebt die Auswahl beim zweiten Tippen oder beim Tippen daneben wieder auf', () => {
    viewer.select(left);
    viewer.select(left);
    expect(viewer.selectedRouteId).toBeNull();
    viewer.select(left);
    viewer.clearSelection();
    expect(viewer.selectedRouteId).toBeNull();
    expect(viewer.isDimmed(right)).toBeFalse();
  });

  it('blättert zu dem Foto, auf dem eine von außen hervorgehobene Route liegt', () => {
    setInputs({ highlightedRouteId: 3 });
    expect(viewer.index).toBe(1);
    expect(viewer.activeRoute?.routeId).toBe(3);
  });

  it('zeigt auf der Routen-Detailseite nur die eine Linie', () => {
    setInputs({ onlyRouteId: 3 });
    expect(viewer.index).toBe(1);
    expect(viewer.visibleRoutes.map(r => r.routeId)).toEqual([3]);
  });

  it('blättert im Kreis und setzt die Auswahl zurück', () => {
    viewer.select(left);
    viewer.step(1);
    expect(viewer.index).toBe(1);
    expect(viewer.selectedRouteId).toBeNull();
    viewer.step(1);
    expect(viewer.index).toBe(0);
  });

  it('legt Plaketten am unteren und rechten Rand nach innen', () => {
    viewer.height = 600;
    const atBottomRight = route(5, 3, [[0.98, 0.99], [0.99, 0.5]]);
    expect(viewer.startBadgeY(atBottomRight)).toBeLessThan(600 * 0.99);
    expect(viewer.topBadgeX(atBottomRight)).toBeLessThan(990);
  });

  it('zeigt nichts an, wenn es keine Wandfotos gibt', () => {
    setInputs({ topos: [] });
    expect(fixture.nativeElement.querySelector('figure')).toBeNull();
  });
});
