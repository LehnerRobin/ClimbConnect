import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Grade } from '../../services/grade.service';
import { TopoImage, TopoRoute } from '../../services/topo.service';
import { TopoPoint, lineColor, linePath } from './topo-geometry';

/** Breite der Zeichenfläche in SVG-Einheiten – wie im Topo-Editor (#308). */
export const CANVAS_WIDTH = 1000;

/** Startpunkte, die näher als dieser Abstand (relativ zum Bild) liegen, gelten als „eng“. */
const CROWDED_DISTANCE = 0.09;

/** Ein Punkt in SVG-Einheiten. */
export interface CanvasPoint { x: number; y: number; }

/**
 * Rechnet einen Topo-Punkt (0–1, relativ zum Foto) in SVG-Einheiten der Zeichenfläche um.
 * @param point  [x, y] relativ zum Foto
 * @param width  Breite der Zeichenfläche
 * @param height Höhe der Zeichenfläche
 */
export function toCanvas(point: TopoPoint, width: number, height: number): CanvasPoint {
  return { x: point[0] * width, y: point[1] * height };
}

/**
 * Prüft, ob der Start einer Route zu nah an einem anderen Start liegt. Dann ist neben der
 * Grad-Plakette kein Platz für den Community-Grad, und er erscheint erst beim Hervorheben.
 */
export function isStartCrowded(route: TopoRoute, all: TopoRoute[]): boolean {
  const start = route.points[0];
  return all.some(other => other.routeId !== route.routeId
    && Math.abs(other.points[0][0] - start[0]) < CROWDED_DISTANCE
    && Math.abs(other.points[0][1] - start[1]) < CROWDED_DISTANCE);
}

/**
 * Zeigt Wandfotos eines Sektors mit den eingezeichneten Routen (#307).
 * Start: gefüllte Plakette mit Grad und Nummer, daneben grau der Community-Grad.
 * Top (Umlenker): Ring mit heller Plakette, ebenfalls mit dem Grad.
 * Drüberfahren (PC) oder Antippen (Handy) hebt eine Linie hervor, die anderen werden blass.
 * Gleicher Stil wie tools/topo/preview.py, siehe docs/TOPO_WORKFLOW.md.
 */
@Component({
  selector: 'app-topo-viewer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './topo-viewer.component.html',
  styleUrl: './topo-viewer.component.css'
})
export class TopoViewerComponent implements OnChanges, OnDestroy {
  private resizeObserver?: ResizeObserver;

  /** Alle Wandfotos des Sektors (GET /api/sectors/{id}/topos). */
  @Input() topos: TopoImage[] = [];
  /** Skala, in der die Grade geliefert wurden – nur für die Linienfarbe. */
  @Input() scale = 'french';
  /** Grad-Tabelle für die Linienfarbe. */
  @Input() grades: Grade[] = [];
  /** Nur diese Route zeigen (Routen-Detailseite); null = alle Routen. */
  @Input() onlyRouteId: number | null = null;
  /** Von außen hervorgehobene Route, z. B. beim Drüberfahren in der Routenliste. */
  @Input() highlightedRouteId: number | null = null;
  /** Link-Ziel „Zur Route“ im Infobereich anzeigen (aus auf der Routen-Detailseite). */
  @Input() showRouteLinks = true;
  /** Route, deren Seite gerade offen ist – für sie kein Link auf sich selbst. */
  @Input() currentRouteId: number | null = null;

  /** Meldet, welche Route angetippt wurde (null = Auswahl aufgehoben). */
  @Output() routeSelected = new EventEmitter<number | null>();

  readonly width = CANVAS_WIDTH;
  /** Höhe der Zeichenfläche – ergibt sich aus dem Seitenverhältnis des Fotos. */
  height = Math.round(CANVAS_WIDTH * 0.66);
  /** Wie viele SVG-Einheiten ein Bildschirm-Pixel sind. Damit bleiben Marker am Handy gleich groß. */
  unit = 1;
  /** Index des angezeigten Wandfotos. */
  index = 0;
  /** Angetippte Route (bleibt hervorgehoben, bis man woanders hintippt). */
  selectedRouteId: number | null = null;
  /** Route unter der Maus. */
  hoveredRouteId: number | null = null;

  /** Das gerade angezeigte Wandfoto. */
  get current(): TopoImage | null {
    return this.topos[this.index] ?? null;
  }

  /** Routen des angezeigten Fotos, die gezeigt werden sollen. */
  get visibleRoutes(): TopoRoute[] {
    const routes = this.current?.routes ?? [];
    return this.onlyRouteId === null ? routes : routes.filter(r => r.routeId === this.onlyRouteId);
  }

  /** Route, die gerade hervorgehoben ist: angetippt vor Maus vor Hervorhebung von außen. */
  get activeRouteId(): number | null {
    return this.selectedRouteId ?? this.hoveredRouteId ?? this.highlightedRouteId;
  }

  /** Die hervorgehobene Route, falls sie auf diesem Foto ist. */
  get activeRoute(): TopoRoute | null {
    return this.visibleRoutes.find(r => r.routeId === this.activeRouteId) ?? null;
  }

  /**
   * Reihenfolge zum Zeichnen: die hervorgehobene Route zuletzt, damit sie über den anderen liegt
   * (SVG kennt keinen z-index).
   */
  get drawOrder(): TopoRoute[] {
    const active = this.activeRouteId;
    return [...this.visibleRoutes].sort((a, b) => Number(a.routeId === active) - Number(b.routeId === active));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['topos'] || changes['onlyRouteId']) {
      // Bei einer einzelnen Route gleich das Foto zeigen, auf dem sie eingezeichnet ist
      const wanted = this.onlyRouteId ?? null;
      const found = wanted === null ? -1 : this.topos.findIndex(t => t.routes.some(r => r.routeId === wanted));
      this.index = found >= 0 ? found : Math.min(this.index, Math.max(0, this.topos.length - 1));
    }
    if (changes['highlightedRouteId'] && this.highlightedRouteId !== null) {
      // Wird eine Route in der Liste hervorgehoben, die auf einem anderen Foto liegt: dorthin blättern
      const found = this.topos.findIndex(t => t.routes.some(r => r.routeId === this.highlightedRouteId));
      if (found >= 0) this.index = found;
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  /**
   * Höhe der Zeichenfläche an das geladene Foto anpassen und ab jetzt die angezeigte Breite
   * des Fotos beobachten: Marker sollen am Bildschirm immer etwa gleich groß sein, egal wie
   * groß das Foto gerade dargestellt wird.
   */
  onImageLoad(img: HTMLImageElement): void {
    if (img.naturalWidth > 0) this.height = Math.round(CANVAS_WIDTH * img.naturalHeight / img.naturalWidth);
    this.updateUnit(img.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    this.resizeObserver?.disconnect();
    this.resizeObserver = new ResizeObserver(entries => this.updateUnit(entries[0]?.contentRect.width ?? 0));
    this.resizeObserver.observe(img);
  }

  /** SVG-Einheiten pro Bildschirm-Pixel aus der angezeigten Fotobreite. */
  private updateUnit(shownWidth: number): void {
    if (shownWidth > 0) this.unit = CANVAS_WIDTH / shownWidth;
  }

  /** Zum vorherigen bzw. nächsten Wandfoto blättern. */
  step(delta: number): void {
    const count = this.topos.length;
    if (count < 2) return;
    this.index = (this.index + delta + count) % count;
    this.selectedRouteId = null;
    this.hoveredRouteId = null;
  }

  /** Route antippen: hervorheben bzw. beim zweiten Tippen wieder aufheben. */
  select(route: TopoRoute, event?: Event): void {
    event?.stopPropagation();
    this.selectedRouteId = this.selectedRouteId === route.routeId ? null : route.routeId;
    this.routeSelected.emit(this.selectedRouteId);
  }

  /** Tippen aufs Foto neben die Linien hebt die Auswahl auf. */
  clearSelection(): void {
    if (this.selectedRouteId === null) return;
    this.selectedRouteId = null;
    this.routeSelected.emit(null);
  }

  /** SVG-Pfad der geglätteten Linie. */
  path(route: TopoRoute): string {
    return linePath(route.points, this.width, this.height);
  }

  /** Erster Punkt (Einstieg) in SVG-Einheiten. */
  start(route: TopoRoute): CanvasPoint {
    return toCanvas(route.points[0], this.width, this.height);
  }

  /** Letzter Punkt (Umlenker) in SVG-Einheiten. */
  top(route: TopoRoute): CanvasPoint {
    return toCanvas(route.points[route.points.length - 1], this.width, this.height);
  }

  /**
   * Obere Kante der Start-Plakette: normalerweise knapp unter dem Einstieg. Liegt der Einstieg
   * ganz unten im Foto, kommt sie darüber, damit sie nicht abgeschnitten wird.
   */
  startBadgeY(route: TopoRoute): number {
    const s = this.start(route);
    const below = s.y + 6 * this.unit;
    return below + 40 * this.unit > this.height ? s.y - 46 * this.unit : below;
  }

  /** Linke Kante der Top-Plakette: rechts vom Umlenker, am rechten Bildrand links davon. */
  topBadgeX(route: TopoRoute): number {
    const e = this.top(route);
    const width = this.badgeWidth(this.gradeText(route));
    const right = e.x + 12 * this.unit;
    return right + width > this.width ? e.x - 12 * this.unit - width : right;
  }

  /** Linienfarbe nach Schwierigkeit. */
  color(route: TopoRoute): string {
    return lineColor(route.grade, this.scale, this.grades);
  }

  /** Grad für die Plaketten; „?“ wenn die Route keinen Grad hat. */
  gradeText(route: TopoRoute): string {
    return route.grade || '?';
  }

  /** Breite einer Plakette in SVG-Einheiten – grob nach Zeichenanzahl geschätzt. */
  badgeWidth(text: string): number {
    return (text.length * 8 + 12) * this.unit;
  }

  /** Community-Grad neben dem Start zeigen? Nur wenn er existiert und Platz ist oder die Route aktiv ist. */
  showCommunityGrade(route: TopoRoute): boolean {
    if (!route.communityGrade) return false;
    return route.routeId === this.activeRouteId || !isStartCrowded(route, this.visibleRoutes);
  }

  /** Andere Routen blass, solange eine hervorgehoben ist. */
  isDimmed(route: TopoRoute): boolean {
    const active = this.activeRoute;
    return active !== null && active.routeId !== route.routeId;
  }

  /** Vorlesbarer Text pro Linie. */
  ariaLabel(route: TopoRoute): string {
    const community = route.communityGrade ? `, gefühlt ${route.communityGrade}` : '';
    return `Route ${route.number}: ${route.name}, Grad ${this.gradeText(route)}${community}`;
  }
}
