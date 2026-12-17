import { AreaOverviewItem, countsText, filterOverview, missingLabel } from '../shared/area-overview';
import { NotificationService } from '../../services/notification.service';
import { Component, OnInit, inject, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, AreaSaveRequest, RouteSaveRequest, SectorSaveRequest, mailHinweis } from '../../services/admin.service';
import { Area, AreasService, ClimbingRoute, Sector } from '../../services/areas.service';
import { Grade, GradeService, gradeLabel } from '../../services/grade.service';
import { ActivatedRoute, Router } from '@angular/router';
import { FeedbackService } from '../../services/feedback.service';
import { ModerationService } from '../../services/moderation.service';
import { environment } from '../../environments/environment';
import { AreaPickerComponent } from '../shared/area-picker.component';
import { isRoughlyInAustria, mapLink, parseCoordinates } from '../shared/coordinates';
import { uploadErrorMessage } from '../shared/image-prepare';
import { CaseListComponent } from './moderation/case-list.component';
import { FeedbackListComponent } from './feedback/feedback-list.component';
import { AdminReportsComponent } from './reports/admin-reports.component';
import { AdminOverviewComponent } from './admin-overview.component';
import { TopoEditorComponent } from './topos/topo-editor.component';
import { AdminAppointmentsComponent } from './appointments/admin-appointments.component';
import { AdminUsersComponent } from './users/admin-users.component';
import { PendingReportsService } from '../../services/pending-reports.service';
import { COMPASS, orientationError } from '../shared/sun';
import { CarabinerSpinnerComponent } from '../shared/carabiner-spinner.component';

type AdminTab = 'overview' | 'areas' | 'sectors' | 'routes' | 'topos' | 'appointments' | 'users' | 'reports' | 'moderation' | 'feedback';

/** Alle Tabs – zum Prüfen von ?tab=… in der URL. */
const ADMIN_TABS: AdminTab[] = ['overview', 'areas', 'sectors', 'routes', 'topos', 'appointments', 'users', 'reports', 'moderation', 'feedback'];

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, CaseListComponent, FeedbackListComponent, AdminReportsComponent, AdminAppointmentsComponent, AdminUsersComponent, TopoEditorComponent, AreaPickerComponent, AdminOverviewComponent, CarabinerSpinnerComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {

  private adminService = inject(AdminService);
  private areasService = inject(AreasService);
  private gradeService = inject(GradeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private feedbackService = inject(FeedbackService);
  private moderationService = inject(ModerationService);
  private notifications = inject(NotificationService);
  private host = inject(ElementRef<HTMLElement>);
  /** Zähler wartender Reports für den Reiter (#320) – wird vom Menü aktuell gehalten. */
  readonly pendingReports = inject(PendingReportsService);

  /** Grad-Tabelle aus dem Backend (GET /api/grades) für die Grad-Auswahl bei Routen. */
  grades: Grade[] = [];
  readonly gradeLabel = gradeLabel;

  /** Ohne ?tab= startet der Admin-Bereich mit der Übersicht (#327). */
  activeTab: AdminTab = 'overview';

  /**
   * Gewähltes Gebiet und Sektor – gelten für alle Reiter und stehen in der Adresse
   * (?tab=routes&area=3&sector=5), damit Neu laden und Links die Auswahl behalten (#464).
   */
  currentAreaId: number | null = null;
  currentSectorId: number | null = null;
  /** ?edit=<id> von der Gebietsseite (#465): dieses Gebiet bzw. diesen Sektor gleich im Formular öffnen. */
  private pendingEditId: number | null = null;

  // ── Gebiete ────────────────────────────────────────────────────────────────
  areas: Area[] = [];
  /** Admin-Übersicht der Gebiete mit Zählern und fehlenden Infos (#463). */
  overview: AreaOverviewItem[] = [];
  areaSearch = '';
  /** Feld „Koordinaten einfügen“ im Gebietsformular (#467). */
  coordinatePaste = '';
  coordinatePasteError = '';
  /** Gebietsbild wird gerade hochgeladen (#468). */
  areaImageUploading = false;
  onlyIncomplete = false;
  readonly missingLabel = missingLabel;
  readonly countsText = countsText;
  showAreaForm = false;
  editingArea: Area | null = null;
  areaForm = this.emptyAreaForm();

  // ── Sektoren ───────────────────────────────────────────────────────────────
  selectedAreaForSectors: Area | null = null;
  sectors: Sector[] = [];
  showSectorForm = false;
  editingSector: Sector | null = null;
  sectorForm = { name: '', description: '', orientation: null as number | null };
  /** Himmelsrichtungen für die Auswahl der Ausrichtung (#323). */
  readonly compass = COMPASS;

  // ── Routen ─────────────────────────────────────────────────────────────────
  selectedAreaForRoutes: Area | null = null;
  sectorsForRoutes: Sector[] = [];
  selectedSectorForRoutes: Sector | null = null;
  routes: ClimbingRoute[] = [];
  showRouteForm = false;
  editingRoute: ClimbingRoute | null = null;
  routeForm = { name: '', grade: '', style: '', lengthMeters: null as number | null, description: '' };

  errorMsg = '';
  successMsg = '';
  /** Fehler beim Speichern – steht direkt über den Knöpfen des offenen Formulars (#462). */
  formError = '';
  /** true, solange ein Formular gespeichert wird: Knopf gesperrt, zeigt „Speichere …“ (#462). */
  saving = false;

  /** Hinweis, wenn der Mailversand gestört ist oder der Schlüssel bald abläuft (#427); null = alles gut. */
  mailHinweis: { art: 'gestört' | 'warnung'; text: string } | null = null;
  /** Lokale Testversion ohne Brevo-Schlüssel: neutraler Hinweis statt roter Störung (#466). */
  localMailHint = false;
  /** Zähler an den Reitern (#466): ungelesenes Feedback und offene Pinnwand-Fälle. */
  unreadFeedback = 0;
  openCases = 0;
  backupLoading = false;

  readonly styles = ['Sport', 'Trad', 'Boulder', 'Multi-Pitch', 'Klettersteig'];
  /** Stile, die es in der Datenbank schon gibt (z. B. „Vorstieg“ aus dem Topo-Import, #461). */
  knownStyles: string[] = [];

  ngOnInit(): void {
    // ?tab=moderation öffnet direkt einen Tab (z. B. nach "Fall erledigen")
    const params = this.route.snapshot.queryParamMap;
    this.currentAreaId   = positiveInt(params.get('area'));
    this.currentSectorId = this.currentAreaId ? positiveInt(params.get('sector')) : null;
    this.pendingEditId   = positiveInt(params.get('edit'));
    const tab = params.get('tab') as AdminTab | null;
    if (tab && ADMIN_TABS.includes(tab)) {
      this.activeTab = tab;
    }
    this.loadAreas();
    this.loadMailHealth();
    this.loadCounts();
    // Ohne diese Liste fehlt nur die Auswahl vorhandener Stile – kein Fehlerhinweis nötig
    this.areasService.getRouteStyles().subscribe({ next: styles => this.knownStyles = styles, error: () => {} });
    this.gradeService.getGrades().subscribe({
      next: grades => this.grades = grades,
      error: () => this.errorMsg = 'Grad-Liste konnte nicht geladen werden.'
    });
  }

  /** Fragt einmal beim Öffnen den Mailversand ab. Ein Fehler beim Abfragen selbst zeigt keinen Hinweis. */
  loadMailHealth(): void {
    this.adminService.getMailHealth().subscribe({
      next: health => {
        this.mailHinweis = mailHinweis(health);
        this.localMailHint = !environment.production && health?.grund === 'kein_schluessel';
      },
      error: () => this.mailHinweis = null
    });
  }

  /** Lädt die Zähler für Feedback und Pinnwand. Fehler blenden nur den Zähler aus. */
  loadCounts(): void {
    this.feedbackService.getAll().subscribe({
      next: list => this.unreadFeedback = list.filter(f => !f.isRead).length,
      error: () => this.unreadFeedback = 0
    });
    this.moderationService.getCases().subscribe({
      next: cases => this.openCases = cases.length,
      error: () => this.openCases = 0
    });
  }

  setTab(tab: AdminTab): void {
    // Nach dem Bearbeiten in Feedback/Pinnwand stimmen die Zähler beim nächsten Reiterwechsel wieder
    if (this.activeTab === 'feedback' || this.activeTab === 'moderation') this.loadCounts();
    this.activeTab = tab;
    this.clearMessages();
    this.resetForms();
    this.writeSelectionToUrl();
    this.applySelection();
  }

  // ── Gemeinsame Auswahl (#464) ──────────────────────────────────────────────

  /** Gebiet in einem beliebigen Reiter gewählt: gilt ab jetzt überall. */
  pickArea(area: Area): void {
    if (area.id !== this.currentAreaId) this.currentSectorId = null;
    this.currentAreaId = area.id;
    this.writeSelectionToUrl();
    this.applySelection();
  }

  /** Sektor im Reiter Routen gewählt (undefined = „— Sektor wählen —“). */
  pickSector(sector: Sector | undefined): void {
    this.currentSectorId = sector?.id ?? null;
    this.writeSelectionToUrl();
    this.selectSectorForRoutes(sector);
  }

  /** Auswahl aus dem Topo-Editor übernehmen, damit sie in den anderen Reitern gilt. */
  onTopoSelection(sel: { areaId: number | null; sectorId: number | null }): void {
    this.currentAreaId = sel.areaId;
    this.currentSectorId = sel.sectorId;
    this.writeSelectionToUrl();
  }

  /** Sprung aus der Sektorliste: „Routen →“ bzw. „Topo →“. */
  jumpToSector(sector: Sector, tab: 'routes' | 'topos'): void {
    this.currentSectorId = sector.id;
    this.setTab(tab);
  }

  /**
   * Überträgt die gemeinsame Auswahl auf den aktiven Reiter. Lädt nur, wenn sich etwas geändert hat,
   * und darf deshalb mehrfach aufgerufen werden (z. B. nach dem Laden der Gebiete).
   */
  private applySelection(): void {
    const area = this.currentAreaId ? this.areaById(this.currentAreaId) : undefined;
    if (!area) return;
    if (this.activeTab === 'sectors' && this.selectedAreaForSectors?.id !== area.id) {
      this.selectAreaForSectors(area);
    }
    if (this.activeTab === 'routes') {
      if (this.selectedAreaForRoutes?.id !== area.id) {
        this.selectAreaForRoutes(area, this.currentSectorId);
      } else if (this.selectedSectorForRoutes?.id !== this.currentSectorId) {
        this.selectSectorForRoutes(this.sectorsForRoutes.find(s => s.id === this.currentSectorId));
      }
    }
  }

  /** Öffnet das Gebietsformular, wenn die Gebietsseite mit ?tab=areas&edit=<id> hierher verlinkt hat (#465). */
  private openPendingAreaEdit(): void {
    if (this.activeTab !== 'areas' || !this.pendingEditId) return;
    const area = this.areaById(this.pendingEditId);
    this.pendingEditId = null;
    if (area) this.startEditArea(area);
  }

  /** Öffnet das Sektorformular nach ?tab=sectors&area=…&edit=<id> (#465). */
  private openPendingSectorEdit(): void {
    if (this.activeTab !== 'sectors' || !this.pendingEditId) return;
    const sector = this.sectors.find(s => s.id === this.pendingEditId);
    this.pendingEditId = null;
    if (sector) this.startEditSector(sector);
  }

  /** Schreibt Reiter und Auswahl in die Adresse, ohne einen neuen Verlaufseintrag (Zurück-Knopf bleibt sinnvoll). */
  private writeSelectionToUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: this.activeTab, area: this.currentAreaId, sector: this.currentSectorId },
      replaceUrl: true
    });
  }

  // ── Beispieldaten entfernen (#315) ─────────────────────────────────────────

  demoBusy = false;

  /**
   * Holt erst die Vorschau, zeigt sie zur Bestätigung an und löscht erst danach.
   * Erfundene Routen in echten Gebietsnamen sollen nicht auf der Live-Seite stehen.
   */
  removeDemoData(): void {
    this.demoBusy = true;
    this.successMsg = '';
    this.errorMsg = '';
    this.adminService.previewDemoData().subscribe({
      next: preview => {
        if (preview.routes === 0 && preview.areas === 0) {
          this.demoBusy = false;
          this.successMsg = 'Keine Beispieldaten mehr vorhanden.';
          return;
        }
        const kept = preview.keptAreaNames.length
          ? `

Bleiben stehen (enthalten eigene Daten): ${preview.keptAreaNames.join(', ')}` : '';
        const ok = window.confirm(
          `Erfundene Beispieldaten endgültig löschen?

` +
          `${preview.areas} Gebiete (${preview.areaNames.join(', ') || '–'}), ${preview.sectors} Sektoren, ${preview.routes} Routen.
` +
          `Damit verschwinden auch: ${preview.progresses} Begehungen, ${preview.appointments} Sessions, ` +
          `${preview.feedback} Feedback-Einträge, ${preview.reports} Reports.${kept}

` +
          `Tipp: vorher ein Backup herunterladen.`);
        if (!ok) { this.demoBusy = false; return; }

        this.adminService.removeDemoData().subscribe({
          next: done => {
            this.demoBusy = false;
            this.successMsg = `Beispieldaten entfernt: ${done.areas} Gebiete, ${done.sectors} Sektoren, ${done.routes} Routen.`;
            this.loadAreas();
          },
          error: () => { this.demoBusy = false; this.errorMsg = 'Beispieldaten konnten nicht entfernt werden.'; }
        });
      },
      error: () => { this.demoBusy = false; this.errorMsg = 'Vorschau konnte nicht geladen werden.'; }
    });
  }

  // ── Backup ─────────────────────────────────────────────────────────────────

  /**
   * Lädt das Backup (Datenbank + Bilder als ZIP) und speichert es über einen
   * temporären Link. Ein normaler Link ginge nicht, weil der Download den Login-Token braucht.
   */
  downloadBackup(): void {
    this.clearMessages();
    this.backupLoading = true;
    this.adminService.downloadBackup().subscribe({
      next: blob => {
        const url  = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `climbconnect-backup-${new Date().toISOString().slice(0, 10)}.zip`;
        link.click();
        URL.revokeObjectURL(url);
        this.backupLoading = false;
        this.successMsg = 'Backup heruntergeladen. Bitte sicher aufbewahren – es enthält alle Benutzerdaten.';
      },
      error: () => {
        this.backupLoading = false;
        this.errorMsg = 'Backup konnte nicht erstellt werden.';
      }
    });
  }

  // ── Gebiete ────────────────────────────────────────────────────────────────

  loadAreas(): void {
    this.areasService.getAreas().subscribe({
      next: (data) => { this.areas = data; this.applySelection(); this.openPendingAreaEdit(); },
      error: () => { this.errorMsg = 'Gebiete konnten nicht geladen werden.'; }
    });
    this.adminService.getAreaOverview().subscribe({
      next: (data) => { this.overview = data; },
      error: () => { this.overview = []; }
    });
  }

  /**
   * Eingefügter Text wie „47.8634, 13.8392“ (Google Maps) füllt Breiten- und Längengrad (#467).
   * Solange nichts Gültiges erkannt wird, bleiben die Felder unverändert.
   */
  applyCoordinatePaste(text: string): void {
    if (!text.trim()) { this.coordinatePasteError = ''; return; }
    const c = parseCoordinates(text);
    if (!c) {
      this.coordinatePasteError = 'Nicht erkannt – Format z. B. „47.8634, 13.8392“ (Breite, Länge).';
      return;
    }
    this.areaForm.latitude = c.lat;
    this.areaForm.longitude = c.lon;
    this.coordinatePasteError = '';
  }

  /**
   * Foto als Gebietsbild hochladen (#468): wird im Browser verkleinert und ohne GPS-Daten
   * hochgeladen (wie bei Kommentaren) und erst mit „Speichern“ am Gebiet eingetragen.
   * Das alte Bild löscht das Backend beim Speichern, wenn es sonst nirgends verwendet wird.
   */
  uploadAreaImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.areaImageUploading = true;
    this.areasService.uploadImage(file).subscribe({
      next: ({ url }) => {
        this.areaImageUploading = false;
        this.areaForm.imageUrl = url;
        this.notifications.showSuccess('Foto hochgeladen – zum Übernehmen noch „Speichern“ drücken.');
      },
      error: (err) => {
        this.areaImageUploading = false;
        this.fail(uploadErrorMessage(err, 'Das Foto konnte nicht hochgeladen werden.'));
      }
    });
  }

  /** Gebietsbild entfernen (wirkt beim Speichern). */
  removeAreaImage(): void {
    this.areaForm.imageUrl = '';
  }

  /** Liegen die eingetragenen Koordinaten grob in Österreich? Nur für einen Warnhinweis. */
  get coordinatesInAustria(): boolean {
    const { latitude, longitude } = this.areaForm;
    return latitude == null || longitude == null || isRoughlyInAustria(latitude, longitude);
  }

  /** Kontroll-Link zur Karte für die eingetragenen Koordinaten. */
  get coordinateMapLink(): string {
    return mapLink(this.areaForm.latitude ?? 0, this.areaForm.longitude ?? 0);
  }

  /** Gebietsliste nach Suche und Filter „nur unvollständige“ (#463). */
  get visibleOverview(): AreaOverviewItem[] {
    return filterOverview(this.overview, this.areaSearch, this.onlyIncomplete);
  }

  /** Anzahl der Gebiete, denen noch etwas fehlt – für die Beschriftung des Filters. */
  get incompleteCount(): number {
    return this.overview.filter(a => a.missing.length > 0).length;
  }

  /** Vollständige Gebietsdaten (für Formular und Löschen) zu einer Übersichtszeile. */
  areaById(id: number): Area | undefined {
    return this.areas.find(a => a.id === id);
  }

  /** Bearbeiten aus der Übersicht. */
  editAreaById(id: number): void {
    const area = this.areaById(id);
    if (area) this.startEditArea(area);
  }

  /** Löschen aus der Übersicht. */
  deleteAreaById(id: number): void {
    const area = this.areaById(id);
    if (area) this.deleteArea(area);
  }

  /** Sprung „Sektoren →“: Reiter Sektoren mit diesem Gebiet öffnen. */
  showSectorsOf(id: number): void {
    if (!this.areaById(id)) return;
    this.currentAreaId = id;
    this.currentSectorId = null;
    this.setTab('sectors');
  }

  startCreateArea(): void {
    this.editingArea = null;
    this.areaForm = this.emptyAreaForm();
    this.showAreaForm = true;
    this.openForm();
  }

  startEditArea(area: Area): void {
    this.editingArea = area;
    this.areaForm = {
      name: area.name ?? '',
      location: area.location ?? '',
      description: area.description ?? '',
      imageUrl: area.imageUrl ?? '',
      // Koordinaten übernehmen, sonst würde das Speichern sie löschen (PUT ersetzt alle Felder)
      latitude: area.latitude ?? null,
      longitude: area.longitude ?? null,
      // Gebietsinfos (#349) ebenfalls übernehmen
      approach: area.approach ?? '',
      parking: area.parking ?? '',
      orientation: area.orientation ?? '',
      rock: area.rock ?? '',
      // Erschließer (#318)
      developedBy: area.developedBy ?? '',
      // Sperre (#350)
      closureReason: area.closureReason ?? '',
      closedFrom: area.closedFrom ?? '',
      closedUntil: area.closedUntil ?? ''
    };
    this.showAreaForm = true;
    this.openForm();
  }

  saveArea(): void {
    if (this.saving) return;
    if (!this.areaForm.name.trim()) { this.fail('Name ist erforderlich.'); return; }
    const coordinateError = this.validateCoordinates(this.areaForm.latitude, this.areaForm.longitude);
    if (coordinateError) { this.fail(coordinateError); return; }
    this.clearMessages();

    const payload: AreaSaveRequest = {
      name:        this.areaForm.name.trim(),
      location:    this.areaForm.location.trim() || null,
      description: this.areaForm.description.trim() || null,
      imageUrl:    this.areaForm.imageUrl.trim() || null,
      latitude:    this.areaForm.latitude,
      longitude:   this.areaForm.longitude,
      approach:    this.areaForm.approach.trim() || null,
      parking:     this.areaForm.parking.trim() || null,
      orientation: this.areaForm.orientation.trim() || null,
      rock:        this.areaForm.rock.trim() || null,
      developedBy: this.areaForm.developedBy.trim() || null,
      closureReason: this.areaForm.closureReason.trim() || null,
      closedFrom:    this.areaForm.closureReason.trim() ? (this.areaForm.closedFrom || null) : null,
      closedUntil:   this.areaForm.closureReason.trim() ? (this.areaForm.closedUntil || null) : null
    };

    const req = this.editingArea
      ? this.adminService.updateArea(this.editingArea.id, payload)
      : this.adminService.createArea(payload);

    this.saving = true;
    req.subscribe({
      next: () => {
        this.ok(this.editingArea ? 'Gebiet aktualisiert.' : 'Gebiet erstellt.');
        this.showAreaForm = false;
        this.loadAreas();
      },
      error: (err) => this.fail(err?.error?.error ?? 'Fehler beim Speichern.')
    });
  }

  /**
   * Prüft die Koordinaten: entweder beide leer (Gebiet erscheint nicht auf der Karte)
   * oder beide gesetzt und im gültigen Bereich. Gibt die Fehlermeldung zurück oder null.
   */
  /** Leeres Gebietsformular inkl. Gebietsinfos (#349). */
  private emptyAreaForm() {
    return {
      name: '', location: '', description: '', imageUrl: '',
      latitude: null as number | null, longitude: null as number | null,
      approach: '', parking: '', orientation: '', rock: '', developedBy: '',
      closureReason: '', closedFrom: '', closedUntil: ''
    };
  }

  private validateCoordinates(latitude: number | null, longitude: number | null): string | null {
    if (latitude == null && longitude == null) return null;
    if (latitude == null || longitude == null) {
      return 'Bitte Breiten- und Längengrad beide angeben oder beide leer lassen.';
    }
    if (latitude < -90 || latitude > 90)     return 'Der Breitengrad muss zwischen -90 und 90 liegen.';
    if (longitude < -180 || longitude > 180) return 'Der Längengrad muss zwischen -180 und 180 liegen.';
    return null;
  }

  deleteArea(area: Area): void {
    if (!confirm(`Gebiet "${area.name}" wirklich löschen? Alle zugehörigen Sektoren und Routen werden ebenfalls gelöscht.`)) return;
    this.adminService.deleteArea(area.id).subscribe({
      next: () => { this.ok('Gebiet gelöscht.'); this.loadAreas(); },
      error: (err) => this.notifications.showError(err?.error?.error ?? 'Fehler beim Löschen.')
    });
  }

  // ── Sektoren ───────────────────────────────────────────────────────────────

  /** Wird auch mit undefined aufgerufen, wenn im Auswahlfeld „— Gebiet wählen —" gewählt wird. */
  selectAreaForSectors(area: Area | undefined): void {
    this.selectedAreaForSectors = area ?? null;
    this.showSectorForm = false;
    this.editingSector = null;
    this.clearMessages();
    if (!area) { this.sectors = []; return; }
    this.areasService.getSectorsByArea(area.id).subscribe({
      next: (data) => { this.sectors = data; this.openPendingSectorEdit(); },
      error: () => { this.errorMsg = 'Sektoren konnten nicht geladen werden.'; }
    });
  }

  startCreateSector(): void {
    this.editingSector = null;
    this.sectorForm = { name: '', description: '', orientation: null };
    this.showSectorForm = true;
    this.openForm();
  }

  /** Ist die Ausrichtung keine der 8 Himmelsrichtungen? Dann zeigt die Auswahl „genau“. */
  get customOrientation(): boolean {
    const o = this.sectorForm.orientation;
    return o != null && !COMPASS.some(c => c.degrees === o);
  }

  /** Leeres Gradfeld → keine Ausrichtung (statt 0 = Nord). */
  setOrientation(value: number | string | null): void {
    this.sectorForm.orientation = value === '' || value == null ? null : Number(value);
  }

  startEditSector(sector: Sector): void {
    this.editingSector = sector;
    // Ausrichtung übernehmen, sonst würde das Speichern sie löschen (PUT ersetzt alle Felder)
    this.sectorForm = { name: sector.name ?? '', description: sector.description ?? '',
                        orientation: sector.orientationDegrees ?? null };
    this.showSectorForm = true;
    this.openForm();
  }

  saveSector(): void {
    if (this.saving) return;
    if (!this.sectorForm.name.trim()) { this.fail('Name ist erforderlich.'); return; }
    const orientationProblem = orientationError(this.sectorForm.orientation);
    if (orientationProblem) { this.fail(orientationProblem); return; }
    const area = this.selectedAreaForSectors;
    if (!area) return;
    this.clearMessages();

    const payload: SectorSaveRequest = {
      name:        this.sectorForm.name.trim(),
      description: this.sectorForm.description.trim() || null,
      orientationDegrees: this.sectorForm.orientation
    };

    const req = this.editingSector
      ? this.adminService.updateSector(this.editingSector.id, payload)
      : this.adminService.createSector(area.id, payload);

    this.saving = true;
    req.subscribe({
      next: () => {
        this.ok(this.editingSector ? 'Sektor aktualisiert.' : 'Sektor erstellt.');
        this.showSectorForm = false;
        this.selectAreaForSectors(area);
      },
      error: (err) => this.fail(err?.error?.error ?? 'Fehler beim Speichern.')
    });
  }

  deleteSector(sector: Sector): void {
    if (!confirm(`Sektor "${sector.name}" wirklich löschen? Alle zugehörigen Routen werden ebenfalls gelöscht.`)) return;
    const area = this.selectedAreaForSectors;
    this.adminService.deleteSector(sector.id).subscribe({
      next: () => {
        this.ok('Sektor gelöscht.');
        this.selectAreaForSectors(area ?? undefined);
      },
      error: (err) => this.notifications.showError(err?.error?.error ?? 'Fehler beim Löschen.')
    });
  }

  // ── Routen ─────────────────────────────────────────────────────────────────

  /** Wird auch mit undefined aufgerufen, wenn im Auswahlfeld „— Gebiet wählen —" gewählt wird. */
  selectAreaForRoutes(area: Area | undefined, sectorId: number | null = null): void {
    this.selectedAreaForRoutes = area ?? null;
    this.selectedSectorForRoutes = null;
    this.sectorsForRoutes = [];
    this.routes = [];
    this.showRouteForm = false;
    this.clearMessages();
    if (!area) return;
    this.areasService.getSectorsByArea(area.id).subscribe({
      next: (data) => {
        this.sectorsForRoutes = data;
        // Gemerkter Sektor (#464): direkt dessen Routen laden
        const sector = sectorId ? data.find(s => s.id === sectorId) : undefined;
        if (sector) this.selectSectorForRoutes(sector);
      },
      error: () => { this.errorMsg = 'Sektoren konnten nicht geladen werden.'; }
    });
  }

  /**
   * Wird auch mit undefined aufgerufen, wenn „— Sektor wählen —" gewählt wird.
   * Routen immer in französischer Skala laden: So wird der Grad gespeichert und geprüft.
   */
  selectSectorForRoutes(sector: Sector | undefined): void {
    this.selectedSectorForRoutes = sector ?? null;
    this.showRouteForm = false;
    this.editingRoute = null;
    this.clearMessages();
    if (!sector) { this.routes = []; return; }
    this.areasService.getRoutesBySector(sector.id, 'french').subscribe({
      next: (data) => { this.routes = data; },
      error: () => { this.errorMsg = 'Routen konnten nicht geladen werden.'; }
    });
  }

  /**
   * Auswahl im Stil-Feld: feste Liste, Stile aus der Datenbank und der aktuelle Stil der Route –
   * ohne Doppelte, damit ein unbekannter Stil nie leer angezeigt wird und beim Speichern verloren geht (#461).
   */
  get styleOptions(): string[] {
    const current = this.routeForm.style.trim();
    const all = [...this.styles, ...this.knownStyles, ...(current ? [current] : [])];
    const seen = new Set<string>();
    return all.filter(s => {
      const key = s.toLowerCase();
      if (!s.trim() || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  startCreateRoute(): void {
    this.editingRoute = null;
    this.routeForm = { name: '', grade: '', style: 'Sport', lengthMeters: null, description: '' };
    this.showRouteForm = true;
    this.openForm();
  }

  startEditRoute(route: ClimbingRoute): void {
    this.editingRoute = route;
    this.routeForm = {
      name:         route.name ?? '',
      grade:        route.grade ?? '',
      style:        route.style ?? '',
      lengthMeters: route.lengthMeters ?? null,
      description:  route.description ?? ''
    };
    this.showRouteForm = true;
    this.openForm();
  }

  saveRoute(): void {
    if (this.saving) return;
    if (!this.routeForm.name.trim()) { this.fail('Name ist erforderlich.'); return; }
    if (!this.routeForm.grade.trim()) { this.fail('Bitte einen Grad auswählen.'); return; }
    const sector = this.selectedSectorForRoutes;
    if (!sector) return;
    this.clearMessages();

    const payload: RouteSaveRequest = {
      name:         this.routeForm.name.trim(),
      grade:        this.routeForm.grade.trim().toLowerCase(),
      style:        this.routeForm.style.trim() || null,
      lengthMeters: this.routeForm.lengthMeters ?? null,
      description:  this.routeForm.description.trim() || null
    };

    const req = this.editingRoute
      ? this.adminService.updateRoute(this.editingRoute.id, payload)
      : this.adminService.createRoute(sector.id, payload);

    this.saving = true;
    req.subscribe({
      next: () => {
        this.ok(this.editingRoute ? 'Route aktualisiert.' : 'Route erstellt.');
        this.showRouteForm = false;
        this.selectSectorForRoutes(sector);
      },
      error: (err) => this.fail(err?.error?.error ?? 'Fehler beim Speichern.')
    });
  }

  deleteRoute(route: ClimbingRoute): void {
    if (!confirm(`Route "${route.name}" wirklich löschen?`)) return;
    const sector = this.selectedSectorForRoutes;
    this.adminService.deleteRoute(route.id).subscribe({
      next: () => {
        this.ok('Route gelöscht.');
        this.selectSectorForRoutes(sector ?? undefined);
      },
      error: (err) => this.notifications.showError(err?.error?.error ?? 'Fehler beim Löschen.')
    });
  }

  severityClass(severity: string): string {
    switch (severity?.toLowerCase()) {
      case 'high':   return 'severity-high';
      case 'medium': return 'severity-medium';
      default:       return 'severity-low';
    }
  }

  private clearMessages(): void { this.errorMsg = ''; this.successMsg = ''; this.formError = ''; }

  /** Erfolg: kurzer grüner Hinweis unten am Bildschirm – sichtbar, egal wo man gerade ist (#462). */
  private ok(text: string): void {
    this.saving = false;
    this.formError = '';
    this.successMsg = '';
    this.notifications.showSuccess(text);
  }

  /** Fehler: bleibt beim offenen Formular über den Knöpfen stehen und kommt zusätzlich als Hinweis (#462). */
  private fail(text: string): void {
    this.saving = false;
    this.formError = text;
    this.notifications.showError(text);
  }

  /**
   * Ein Formular wurde geöffnet: alte Fehler weg, Formular in den Blick scrollen und das erste Feld
   * fokussieren (#462). setTimeout, weil das Formular erst nach dem nächsten Rendern existiert.
   */
  private openForm(): void {
    this.formError = '';
    this.coordinatePaste = '';
    this.coordinatePasteError = '';
    setTimeout(() => {
      const form = (this.host.nativeElement as HTMLElement).querySelector?.('.inline-form');
      if (!form) return;
      form.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      (form.querySelector('input, textarea, select') as HTMLElement | null)?.focus({ preventScroll: true });
    });
  }

  private resetForms(): void {
    this.showAreaForm = false;
    this.showSectorForm = false;
    this.showRouteForm = false;
    this.editingArea = null;
    this.editingSector = null;
    this.editingRoute = null;
  }
}

/** Liest eine positive ganze Zahl aus der Adresse, sonst null. */
function positiveInt(value: string | null): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}
