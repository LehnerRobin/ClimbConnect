import { Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild, inject } from '@angular/core';
import { AreaPickerComponent } from '../../shared/area-picker.component';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AdminService } from '../../../services/admin.service';
import { Area, AreasService, ClimbingRoute, Sector } from '../../../services/areas.service';
import { Grade, GradeService, gradeLabel } from '../../../services/grade.service';
import { TopoImage, TopoService } from '../../../services/topo.service';
import { uploadErrorMessage } from '../../shared/image-prepare';
import { MAX_POINTS, MIN_POINTS, TopoPoint, clamp01, gradeColor, linePath, parsePoints } from '../../shared/topo-geometry';
import { CarabinerSpinnerComponent } from '../../shared/carabiner-spinner.component';

/** Breite der SVG-Zeichenfläche; die Höhe richtet sich nach dem Seitenverhältnis des Fotos. */
const CANVAS_WIDTH = 1000;

/**
 * Admin: Topo-Editor (#308). Wandfotos pro Sektor verwalten und Routenlinien einzeichnen.
 *
 * Ablauf: Gebiet → Sektor → Wandfoto wählen, dann eine Route auswählen (oder neu anlegen)
 * und vom Einstieg bis zum Umlenker auf das Foto klicken. Punkte lassen sich ziehen,
 * entfernen oder als JSON einfügen (z. B. von der KI vorgezeichnet, siehe docs/TOPO_WORKFLOW.md).
 * Alle Punkte sind relativ zum Bild (0–1), damit die Linie bei jeder Bildgröße passt.
 */
@Component({
  selector: 'app-topo-editor',
  standalone: true,
  imports: [AreaPickerComponent, FormsModule, CarabinerSpinnerComponent],
  templateUrl: './topo-editor.component.html',
  styleUrls: ['./topo-editor.component.css']
})
export class TopoEditorComponent implements OnInit {
  private readonly areasService = inject(AreasService);
  private readonly adminService = inject(AdminService);
  private readonly topoService = inject(TopoService);
  private readonly gradeService = inject(GradeService);

  @ViewChild('canvas') canvas?: ElementRef<SVGSVGElement>;

  readonly width = CANVAS_WIDTH;
  readonly gradeLabel = gradeLabel;
  readonly gradeColor = gradeColor;

  /** Auswahl aus den anderen Admin-Reitern (#464). */
  @Input() initialAreaId: number | null = null;
  @Input() initialSectorId: number | null = null;
  /** Meldet jede Auswahl zurück, damit sie in den anderen Reitern gilt. */
  @Output() selectionChange = new EventEmitter<{ areaId: number | null; sectorId: number | null }>();

  // Auswahl
  areas: Area[] = [];
  sectors: Sector[] = [];
  areaId: number | null = null;
  sectorId: number | null = null;

  // Daten des Sektors
  topos: TopoImage[] = [];
  routes: ClimbingRoute[] = [];
  grades: Grade[] = [];
  topoId: number | null = null;
  /** Höhe der Zeichenfläche passend zum Foto (wird beim Laden des Bildes gesetzt). */
  height = 750;

  // Bearbeiten einer Linie
  routeId: number | null = null;
  points: TopoPoint[] = [];
  dirty = false;
  private dragIndex: number | null = null;
  private dragMoved = false;
  /** Zeitpunkt, an dem zuletzt ein Punkt losgelassen wurde – der folgende Klick hängt keinen Punkt an. */
  private dragEndedAt = 0;

  // Neue Route nach dem Zeichnen (schneller Ablauf)
  newRoute: { name: string; grade: string; lengthMeters: number | null; style: string } | null = null;

  // Wandfoto-Verwaltung
  uploading = false;
  newTitle = '';
  jsonText = '';

  message = '';
  error = '';
  busy = false;

  ngOnInit(): void {
    this.areasService.getAreas().subscribe({ next: areas => this.areas = areas });
    if (this.initialAreaId) this.selectArea(this.initialAreaId, this.initialSectorId, false);
    this.gradeService.getGrades().subscribe({ next: grades => this.grades = grades });
  }

  // ── Auswahl ────────────────────────────────────────────────────────────────

  /** Gebiet gewählt: Sektoren laden, alles darunter zurücksetzen. */
  selectArea(areaId: number | null, sectorId: number | null = null, notify = true): void {
    this.areaId = areaId;
    this.sectorId = null;
    this.sectors = [];
    this.topos = [];
    this.routes = [];
    this.stopEditing();
    if (notify) this.selectionChange.emit({ areaId, sectorId: null });
    if (areaId) this.areasService.getSectorsByArea(areaId).subscribe({
      next: s => {
        this.sectors = s;
        // Gemerkter Sektor aus den anderen Reitern (#464)
        if (sectorId && s.some(x => x.id === sectorId)) this.selectSector(sectorId, notify);
      }
    });
  }

  /** Sektor gewählt: Wandfotos und Routen laden. */
  selectSector(sectorId: number | null, notify = true): void {
    this.sectorId = sectorId;
    if (notify) this.selectionChange.emit({ areaId: this.areaId, sectorId });
    this.stopEditing();
    this.reload();
  }

  /** Lädt Wandfotos und Routen des Sektors neu; behält das gewählte Foto, wenn es noch existiert. */
  reload(keepTopoId: number | null = this.topoId): void {
    if (!this.sectorId) return;
    const sectorId = this.sectorId;
    this.topoService.getSectorTopos(sectorId).subscribe({
      next: topos => {
        this.topos = topos;
        this.topoId = topos.some(t => t.id === keepTopoId) ? keepTopoId : (topos[0]?.id ?? null);
      },
      error: () => this.error = 'Wandfotos konnten nicht geladen werden.'
    });
    this.areasService.getRoutesBySector(sectorId, 'french').subscribe({ next: r => this.routes = r });
  }

  get topo(): TopoImage | undefined {
    return this.topos.find(t => t.id === this.topoId);
  }

  selectTopo(id: number): void {
    if (this.dirty && !window.confirm('Ungespeicherte Linie verwerfen?')) return;
    this.stopEditing();
    this.topoId = id;
  }

  /** Seitenverhältnis des Fotos übernehmen, damit die Punkte genau auf dem Bild liegen. */
  onImageLoad(img: HTMLImageElement): void {
    if (img.naturalWidth > 0) this.height = Math.round(CANVAS_WIDTH * img.naturalHeight / img.naturalWidth);
  }

  // ── Wandfotos verwalten ────────────────────────────────────────────────────

  /** Foto hochladen (wird im Browser verkleinert, GPS entfernt – #235) und als Wandfoto anlegen. */
  uploadPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.sectorId) return;
    const sectorId = this.sectorId;
    this.uploading = true;
    this.error = '';
    this.areasService.uploadImage(file).subscribe({
      next: ({ url }) => this.topoService.createTopo(sectorId, url, this.newTitle.trim() || null).subscribe({
        next: created => {
          this.uploading = false;
          this.newTitle = '';
          this.message = 'Wandfoto hinzugefügt.';
          this.reload(created.id);
        },
        error: () => { this.uploading = false; this.error = 'Wandfoto konnte nicht angelegt werden.'; }
      }),
      error: err => { this.uploading = false; this.error = uploadErrorMessage(err, 'Upload fehlgeschlagen.'); }
    });
  }

  renameTopo(topo: TopoImage): void {
    const title = window.prompt('Titel des Wandfotos', topo.title ?? '');
    if (title === null) return;
    this.topoService.updateTopo(topo.id, title.trim() || null, topo.sortOrder)
      .subscribe({ next: () => this.reload(), error: () => this.error = 'Titel konnte nicht gespeichert werden.' });
  }

  /** Wandfoto mit dem Nachbarn tauschen (−1 = nach vorne, +1 = nach hinten). */
  moveTopo(topo: TopoImage, direction: -1 | 1): void {
    const index = this.topos.indexOf(topo);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= this.topos.length) return;

    // Neue Reihenfolge durchnummerieren (0, 1, 2, …) und nur geänderte Fotos speichern –
    // so stimmt die Reihenfolge auch, wenn alte Werte Lücken oder Doppelte hatten
    const order = [...this.topos];
    [order[index], order[target]] = [order[target], order[index]];
    const changes = order
      .map((t, i) => ({ t, i }))
      .filter(({ t, i }) => t.sortOrder !== i)
      .map(({ t, i }) => this.topoService.updateTopo(t.id, t.title, i));
    forkJoin(changes).subscribe({
      next: () => this.reload(),
      error: () => this.error = 'Reihenfolge konnte nicht gespeichert werden.'
    });
  }

  deleteTopo(topo: TopoImage): void {
    const lines = topo.routes.length;
    if (!window.confirm(`Wandfoto löschen? ${lines} eingezeichnete Linie(n) gehen verloren, die Routen selbst bleiben.`)) return;
    this.topoService.deleteTopo(topo.id).subscribe({
      next: () => { this.stopEditing(); this.message = 'Wandfoto gelöscht.'; this.reload(null); },
      error: () => this.error = 'Wandfoto konnte nicht gelöscht werden.'
    });
  }

  // ── Routen-Übersicht ───────────────────────────────────────────────────────

  /** Auf welchem Wandfoto die Route eingezeichnet ist (oder null). */
  topoOfRoute(routeId: number): TopoImage | undefined {
    return this.topos.find(t => t.routes.some(r => r.routeId === routeId));
  }

  /** Nummer der Route auf dem aktuellen Foto, wenn sie dort eingezeichnet ist. */
  numberOnTopo(routeId: number): number | null {
    return this.topo?.routes.find(r => r.routeId === routeId)?.number ?? null;
  }

  get editingRoute(): ClimbingRoute | undefined {
    return this.routes.find(r => r.id === this.routeId);
  }

  /** Die anderen Linien auf diesem Foto – blass im Hintergrund. */
  get otherLines(): { routeId: number; path: string; color: string }[] {
    return (this.topo?.routes ?? [])
      .filter(r => r.routeId !== this.routeId)
      .map(r => ({ routeId: r.routeId, path: linePath(r.points, this.width, this.height), color: gradeColor(r.grade) }));
  }

  /** Breite der Grad-Plakette in Zeichenflächen-Einheiten (grob nach Zeichenanzahl). */
  pillWidth(grade: string | null): number {
    return Math.max(40, (grade ?? '?').length * 13 + 22);
  }

  get editPath(): string {
    return linePath(this.points, this.width, this.height);
  }

  get editColor(): string {
    return gradeColor(this.editingRoute?.grade ?? this.newRoute?.grade);
  }

  // ── Linie bearbeiten ───────────────────────────────────────────────────────

  /**
   * Route zum Bearbeiten wählen. Liegt sie schon auf diesem Foto, werden ihre Punkte geladen;
   * liegt sie auf einem anderen, beginnt eine neue Linie (Speichern verschiebt sie hierher).
   */
  startEditing(route: ClimbingRoute): void {
    if (this.dirty && !window.confirm('Ungespeicherte Linie verwerfen?')) return;
    this.newRoute = null;
    this.routeId = route.id;
    const existing = this.topo?.routes.find(r => r.routeId === route.id);
    this.points = existing ? existing.points.map(p => [p[0], p[1]] as TopoPoint) : [];
    this.dirty = false;
    this.message = existing ? '' : 'Klick auf das Foto: zuerst den Einstieg, zuletzt den Umlenker.';
    const elsewhere = this.topoOfRoute(route.id);
    if (!existing && elsewhere) this.message = `Diese Route ist schon auf „${elsewhere.title || 'einem anderen Foto'}“ eingezeichnet – Speichern verschiebt sie hierher.`;
  }

  /** Schneller Ablauf: erst zeichnen, dann Name und Grad der neuen Route eingeben. */
  startNewRoute(): void {
    if (this.dirty && !window.confirm('Ungespeicherte Linie verwerfen?')) return;
    this.routeId = null;
    this.points = [];
    this.dirty = false;
    this.newRoute = { name: '', grade: '', lengthMeters: null, style: '' };
    this.message = 'Linie zeichnen, dann Name und Grad eintragen.';
  }

  stopEditing(): void {
    this.routeId = null;
    this.newRoute = null;
    this.points = [];
    this.dirty = false;
    this.jsonText = '';
    this.dragIndex = null;
  }

  get editing(): boolean {
    return this.routeId !== null || this.newRoute !== null;
  }

  /** Rechnet eine Mausposition in Bildkoordinaten (0–1) um. */
  toRelative(clientX: number, clientY: number): TopoPoint | null {
    const rect = this.canvas?.nativeElement.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return [clamp01((clientX - rect.left) / rect.width), clamp01((clientY - rect.top) / rect.height)];
  }

  /** Klick auf das Foto: Punkt am Ende anhängen (nicht nach dem Ziehen eines Punktes). */
  onCanvasClick(event: MouseEvent): void {
    if (Date.now() - this.dragEndedAt < 300) return;
    const p = this.toRelative(event.clientX, event.clientY);
    if (p) this.addPoint(p);
  }

  addPoint(p: TopoPoint): void {
    if (!this.editing) return;
    if (this.points.length >= MAX_POINTS) { this.error = `Höchstens ${MAX_POINTS} Punkte.`; return; }
    this.points = [...this.points, p];
    this.dirty = true;
    this.error = '';
  }

  /** Punkt greifen – danach folgt er der Maus bzw. dem Finger. */
  onHandleDown(index: number, event: PointerEvent): void {
    event.stopPropagation();
    event.preventDefault();
    this.dragIndex = index;
    this.dragMoved = false;
  }

  onPointerMove(event: PointerEvent): void {
    if (this.dragIndex === null) return;
    const p = this.toRelative(event.clientX, event.clientY);
    if (p) { this.movePoint(this.dragIndex, p); this.dragMoved = true; }
  }

  onPointerUp(): void {
    if (this.dragIndex !== null && this.dragMoved) this.dragEndedAt = Date.now();
    this.dragIndex = null;
  }

  movePoint(index: number, p: TopoPoint): void {
    if (index < 0 || index >= this.points.length) return;
    this.points = this.points.map((q, i) => i === index ? p : q);
    this.dirty = true;
  }

  /** Einzelnen Punkt entfernen (Doppelklick auf den Punkt). */
  removePoint(index: number, event?: Event): void {
    event?.stopPropagation();
    this.points = this.points.filter((_, i) => i !== index);
    this.dirty = true;
  }

  undo(): void {
    if (this.points.length === 0) return;
    this.points = this.points.slice(0, -1);
    this.dirty = true;
  }

  redraw(): void {
    this.points = [];
    this.dirty = true;
  }

  /** Punkte aus dem Textfeld übernehmen (z. B. von der KI vorgezeichnet) – erst prüfen, dann speichern. */
  applyJson(): void {
    const result = parsePoints(this.jsonText);
    if (result.error) { this.error = result.error; return; }
    this.points = result.points!;
    this.dirty = true;
    this.error = '';
    this.message = 'Punkte übernommen – auf dem Foto prüfen, bei Bedarf ziehen, dann speichern.';
  }

  /** Aktuelle Punkte als JSON, z. B. zum Kopieren. */
  get pointsJson(): string {
    return JSON.stringify(this.points);
  }

  get canSave(): boolean {
    if (!this.topoId || this.points.length < MIN_POINTS || this.busy) return false;
    if (this.newRoute) return this.newRoute.name.trim().length > 0 && this.newRoute.grade.length > 0;
    return this.routeId !== null;
  }

  /** Linie speichern; im schnellen Ablauf vorher die neue Route anlegen. */
  save(): void {
    if (!this.canSave || !this.topoId) return;
    const topoId = this.topoId;
    const points = this.points;
    this.busy = true;
    this.error = '';

    if (this.newRoute && this.sectorId) {
      const r = this.newRoute;
      this.adminService.createRoute(this.sectorId, {
        name: r.name.trim(), grade: r.grade, lengthMeters: r.lengthMeters || null, style: r.style.trim() || null
      }).subscribe({
        next: created => this.saveLineFor(created.id, topoId, points, `Route „${created.name}“ angelegt und eingezeichnet.`),
        error: () => { this.busy = false; this.error = 'Route konnte nicht angelegt werden.'; }
      });
      return;
    }
    this.saveLineFor(this.routeId!, topoId, points, 'Linie gespeichert.');
  }

  private saveLineFor(routeId: number, topoId: number, points: TopoPoint[], done: string): void {
    this.topoService.saveLine(routeId, topoId, points).subscribe({
      next: () => {
        this.busy = false;
        this.stopEditing();
        this.message = done;
        this.reload(topoId);
      },
      error: () => { this.busy = false; this.error = 'Linie konnte nicht gespeichert werden.'; }
    });
  }

  /** Gespeicherte Linie der gewählten Route entfernen (die Route bleibt). */
  removeLine(): void {
    if (this.routeId === null || !this.topoOfRoute(this.routeId)) return;
    if (!window.confirm('Linie dieser Route entfernen? Die Route selbst bleibt.')) return;
    this.topoService.deleteLine(this.routeId).subscribe({
      next: () => { this.stopEditing(); this.message = 'Linie entfernt.'; this.reload(); },
      error: () => this.error = 'Linie konnte nicht entfernt werden.'
    });
  }
}
