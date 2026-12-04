import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AreasService, ClimbingRoute, Sector } from '../../services/areas.service';
import { Grade } from '../../services/grade.service';
import { TopoImage } from '../../services/topo.service';
import { TopoViewerComponent } from './topo-viewer.component';
import { gradeClass } from './design-utils';
import {
  Box, Camera, ExplorerPoint, NO_ZOOM, boundingBox, cameraFor, cameraTransform, center,
  gradeRange, hoverCamera, polygonPoints, project, sectorArea
} from './explorer-geometry';

/** Was der Explorer von einem Sektor braucht – passt zu den Sektoren der Gebietsseite. */
export interface ExplorerSector extends Sector {
  routes: ClimbingRoute[];
  topos: TopoImage[];
  loadingRoutes: boolean;
  /** false = Routen noch nicht angefordert; fehlt das Feld, gelten die Routen als geladen. */
  routesLoaded?: boolean;
}

/** Ansicht: Übersicht (ganzes Foto), unterwegs in einen Sektor, im Sektor. */
export type ExplorerPhase = 'overview' | 'entering' | 'inside';

/** Wie lange Kamerafahrten dauern – muss zur CSS-transition passen. */
export const MOVE_MS = 900;

let nextId = 0;

/**
 * Interaktiver Gebiets-Explorer (#370), Idee von Robin: Das Gebietsfoto groß, die Sektoren als
 * Flächen darauf. Drüberfahren hebt einen Sektor hervor (leichter Zoom, Rest abgedunkelt),
 * Klick fährt mit der „Kamera“ hinein, von dort geht man mit den Pfeilen zum Nachbarsektor –
 * wie in alten Point-and-Click-Spielen, nur in Ego-Perspektive.
 *
 * Im Sektor: Wandfoto mit Topo-Linien, falls vorhanden, sonst der vergrößerte Ausschnitt;
 * daneben die Routen. Admins können die Flächen direkt auf dem Foto einzeichnen.
 * Tastatur: Tab/Enter in der Übersicht, ←/→ im Sektor, Esc zurück.
 */
@Component({
  selector: 'app-area-explorer',
  standalone: true,
  imports: [CommonModule, RouterLink, TopoViewerComponent],
  templateUrl: './area-explorer.component.html',
  styleUrl: './area-explorer.component.css'
})
export class AreaExplorerComponent implements OnChanges, OnDestroy {
  private areasService = inject(AreasService);

  /** Gebietsfoto (bzw. Ersatzfoto). */
  @Input({ required: true }) imageUrl = '';
  /** Name des Gebiets für Überschrift und Screenreader. */
  @Input() areaName = '';
  /** Sektoren in der Reihenfolge von links nach rechts. */
  @Input() sectors: ExplorerSector[] = [];
  @Input() grades: Grade[] = [];
  @Input() scale = 'french';
  /** Admin: Flächen einzeichnen und Reihenfolge ändern. */
  @Input() canEdit = false;

  /** Der Explorer braucht die Routen eines Sektors – die Gebietsseite lädt sie (einmal). */
  @Output() needRoutes = new EventEmitter<ExplorerSector>();
  /** Bild konnte nicht geladen werden. */
  @Output() imageError = new EventEmitter<Event>();

  @ViewChild('frame') frame?: ElementRef<HTMLElement>;

  /** Eindeutige Id für SVG-Maske und ARIA (mehrere Explorer auf einer Seite stören sich nicht). */
  readonly uid = `explorer-${nextId++}`;
  readonly gradeClass = gradeClass;
  readonly polygonPoints = polygonPoints;

  phase: ExplorerPhase = 'overview';
  /** Index des Sektors, in dem man ist (bzw. in den man geht). */
  current = 0;
  /** Sektor unter Maus oder Fokus in der Übersicht. */
  hovered: number | null = null;
  /** Bewegung zum Nachbarn: steuert die „um die Ecke“-Animation. */
  walking: 'left' | 'right' | 'in' | 'out' | null = null;
  /** Seitenverhältnis des Fotos (Breite / Höhe). */
  ratio = 16 / 9;
  /** Route in der Liste unter der Maus – wird im Topo hervorgehoben. */
  highlightedRouteId: number | null = null;

  // ── Admin: Flächen einzeichnen ─────────────────────────────────────
  editing = false;
  editIndex = 0;
  draft: ExplorerPoint[] = [];
  saving = false;
  editMessage = '';

  private timer: ReturnType<typeof setTimeout> | null = null;

  /** Flächen aller Sektoren (eingezeichnet oder automatisch). */
  get areas(): ExplorerPoint[][] {
    return this.sectors.map((s, i) => sectorArea(s.overview, i, this.sectors.length));
  }

  get boxes(): Box[] {
    return this.areas.map(boundingBox);
  }

  get currentSector(): ExplorerSector | null {
    return this.sectors[this.current] ?? null;
  }

  /** Aktuelle Kamera: Übersicht (evtl. leicht auf den Hover-Sektor), sonst auf den Sektor. */
  get camera(): Camera {
    if (this.editing) return NO_ZOOM;
    if (this.phase === 'overview') {
      return this.hovered === null ? NO_ZOOM : hoverCamera(this.boxes[this.hovered]);
    }
    return cameraFor(this.boxes[this.current]);
  }

  get stageTransform(): string {
    return cameraTransform(this.camera);
  }

  /** Mittelpunkte der Sektoren im Rahmen – dort sitzen die Namensschilder. */
  get pins(): ExplorerPoint[] {
    const cam = this.camera;
    return this.boxes.map(b => project([center(b)[0], b.y + b.h * 0.12], cam));
  }

  /**
   * Breite des Rahmens: volle Breite, aber nie höher als 78 % des Bildschirms. Der Rahmen hat
   * immer genau das Seitenverhältnis des Fotos – sonst passen die Flächen nicht mehr aufs Bild.
   */
  get frameWidth(): string {
    return `min(100%, calc(78vh * ${this.ratio.toFixed(4)}))`;
  }

  get hasLeft(): boolean { return this.current > 0; }
  get hasRight(): boolean { return this.current < this.sectors.length - 1; }

  /** Infozeile für einen Sektor, z. B. "12 Routen · 5a – 7b". */
  summary(sector: ExplorerSector): string {
    if (sector.loadingRoutes && sector.routes.length === 0) return 'Routen werden geladen …';
    if (sector.routesLoaded === false) return 'Routen ansehen';
    if (sector.routes.length === 0) return 'Routen werden eingepflegt';
    const range = gradeRange(sector.routes.map(r => r.grade), this.grades, this.scale);
    const count = sector.routes.length === 1 ? '1 Route' : `${sector.routes.length} Routen`;
    return range ? `${count} · ${range}` : count;
  }

  onImageLoad(img: HTMLImageElement): void {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) this.ratio = img.naturalWidth / img.naturalHeight;
  }

  // ── Übersicht ──────────────────────────────────────────────────────

  hover(index: number | null): void {
    if (this.phase !== 'overview' || this.editing) return;
    this.hovered = index;
    if (index !== null) this.needRoutes.emit(this.sectors[index]);
  }

  /** In einen Sektor hineingehen (Klick, Enter, Leertaste). */
  enter(index: number): void {
    if (this.editing || this.phase !== 'overview' || !this.sectors[index]) return;
    this.needRoutes.emit(this.sectors[index]);
    this.current = index;
    this.hovered = null;
    this.phase = 'entering';
    this.animate('in', () => this.phase = 'inside');
  }

  /** Zurück zur Übersicht. */
  leave(): void {
    if (this.phase === 'overview') return;
    const from = this.current;
    this.phase = 'overview';
    this.highlightedRouteId = null;
    this.animate('out', () => this.focusSector(from));
  }

  /** Zum Nachbarsektor „um die Ecke“ gehen. */
  go(step: -1 | 1): void {
    const next = this.current + step;
    if (this.phase !== 'inside' || !this.sectors[next]) return;
    this.needRoutes.emit(this.sectors[next]);
    this.highlightedRouteId = null;
    this.current = next;
    this.animate(step < 0 ? 'left' : 'right', () => {});
  }

  @HostListener('keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (this.editing) return;
    if (event.key === 'Escape' && this.phase !== 'overview') { this.leave(); event.preventDefault(); }
    if (this.phase !== 'inside') return;
    if (event.key === 'ArrowLeft') { this.go(-1); event.preventDefault(); }
    if (event.key === 'ArrowRight') { this.go(1); event.preventDefault(); }
  }

  /** Taste auf einer Sektorfläche. */
  onSectorKey(event: KeyboardEvent, index: number): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.enter(index);
    }
  }

  /**
   * Routen aller Sektoren gleich anfordern (es sind nur wenige Sektoren): So stimmen
   * Schilder und Screenreader-Texte („12 Routen · 5a – 7b“) schon vor dem ersten Hover.
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['sectors']) {
      this.sectors.forEach(s => this.needRoutes.emit(s));
      if (this.current >= this.sectors.length) this.current = 0;
    }
  }

  ngOnDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  /**
   * Startet eine Bewegung: CSS übernimmt Kamerafahrt und „Schritte“, hier wird nur gewartet,
   * bis sie vorbei ist. Wer weniger Bewegung eingestellt hat, bekommt den Endzustand sofort.
   */
  private animate(kind: 'left' | 'right' | 'in' | 'out', done: () => void): void {
    if (this.timer) clearTimeout(this.timer);
    const duration = reducedMotion() ? 0 : MOVE_MS;
    this.walking = duration ? kind : null;
    this.timer = setTimeout(() => {
      this.walking = null;
      this.timer = null;
      done();
    }, duration);
  }

  private focusSector(index: number): void {
    const el = this.frame?.nativeElement.querySelector<SVGElement>(`[data-sector="${index}"]`);
    el?.focus?.();
  }

  // ── Admin: Flächen einzeichnen ─────────────────────────────────────

  startEditing(): void {
    this.phase = 'overview';
    this.hovered = null;
    this.editing = true;
    this.editMessage = '';
    this.selectForEdit(0);
  }

  stopEditing(): void {
    this.editing = false;
    this.draft = [];
    this.editMessage = '';
  }

  selectForEdit(index: number): void {
    this.editIndex = index;
    const overview = this.sectors[index]?.overview;
    this.draft = overview && overview.length >= 3 ? overview.map(p => [p[0], p[1]] as ExplorerPoint) : [];
  }

  /** Klick aufs Foto im Bearbeiten-Modus: Punkt an dieser Stelle hinzufügen. */
  addPoint(event: MouseEvent): void {
    if (!this.editing) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    this.draft = [...this.draft, [Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000]];
  }

  undoPoint(): void {
    this.draft = this.draft.slice(0, -1);
  }

  /** Fläche speichern (ab 3 Punkten) oder löschen (leer = automatisch). */
  saveArea(clear = false): void {
    const sector = this.sectors[this.editIndex];
    if (!sector || this.saving) return;
    const points = clear ? null : this.draft;
    if (points && points.length < 3) {
      this.editMessage = 'Mindestens 3 Punkte setzen.';
      return;
    }
    this.saving = true;
    this.areasService.setSectorOverview(sector.id, points, this.editIndex).subscribe({
      next: () => {
        sector.overview = points;
        sector.position = this.editIndex;
        if (clear) this.draft = [];
        this.saving = false;
        this.editMessage = clear ? `Fläche von „${sector.name}“ entfernt.` : `„${sector.name}“ gespeichert.`;
      },
      error: () => {
        this.saving = false;
        this.editMessage = 'Speichern fehlgeschlagen.';
      }
    });
  }

  /** Sektor eine Position nach links/rechts schieben und die Reihenfolge aller speichern. */
  move(step: -1 | 1): void {
    const target = this.editIndex + step;
    if (this.saving || target < 0 || target >= this.sectors.length) return;
    const list = this.sectors;
    [list[this.editIndex], list[target]] = [list[target], list[this.editIndex]];
    this.editIndex = target;
    this.saving = true;
    let pending = list.length;
    let failed = false;
    list.forEach((s, i) => {
      s.position = i;
      // Fläche mitschicken, sonst würde sie gelöscht (points = null heißt löschen)
      this.areasService.setSectorOverview(s.id, s.overview ?? null, i).subscribe({
        next: () => { if (--pending === 0) this.finishMove(failed); },
        error: () => { failed = true; if (--pending === 0) this.finishMove(failed); }
      });
    });
  }

  private finishMove(failed: boolean): void {
    this.saving = false;
    this.editMessage = failed ? 'Reihenfolge nicht vollständig gespeichert.' : 'Reihenfolge gespeichert.';
  }
}

/** Hat der Benutzer „Bewegung reduzieren“ eingestellt? */
function reducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
