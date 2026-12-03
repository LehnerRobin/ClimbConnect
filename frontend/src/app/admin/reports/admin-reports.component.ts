import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminReport, AdminService, ReportStatus } from '../../../services/admin.service';
import { Area, AreasService, ClimbingRoute, Sector } from '../../../services/areas.service';
import { PendingReportsService } from '../../../services/pending-reports.service';
import { ZoomableDirective } from '../../shared/lightbox';

/** Filter oben in der Liste – "all" zeigt alles. */
type ReportFilter = ReportStatus | 'all';

/** Formularzustand beim Anpassen eines Reports. */
interface ReportDraft {
  text: string;
  severity: string;
  areaId: number | null;
  sectorId: number | null;
  routeId: number | null;
}

/**
 * Admin: Safety-Reports prüfen (#224).
 * Neue Meldungen warten, bis der Admin sie freigibt oder ablehnt. Vorher kann er Text,
 * Schweregrad und Zuordnung (Gebiet → Sektor → Route) anpassen. Freigegebene Meldungen
 * werden als „behoben" geschlossen, sobald das Problem weg ist – optional mit Notiz.
 */
@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, ZoomableDirective],
  templateUrl: './admin-reports.component.html',
  styleUrl: './admin-reports.component.css'
})
export class AdminReportsComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly areasService = inject(AreasService);
  private readonly pendingReports = inject(PendingReportsService);

  readonly filters: { value: ReportFilter; label: string }[] = [
    { value: 'Pending',  label: 'Wartet auf Prüfung' },
    { value: 'Approved', label: 'Freigegeben' },
    { value: 'Resolved', label: 'Behoben' },
    { value: 'Rejected', label: 'Abgelehnt' },
    { value: 'all',      label: 'Alle' }
  ];

  reports: AdminReport[] = [];
  filter: ReportFilter = 'Pending';
  loading = true;
  error = '';
  /** Id des Reports, an dem gerade gespeichert wird (Knöpfe sperren). */
  busyId: number | null = null;

  // Bearbeiten
  editingId: number | null = null;
  draft: ReportDraft | null = null;
  areas: Area[] = [];
  sectors: Sector[] = [];
  routes: ClimbingRoute[] = [];

  // Als behoben schließen
  resolvingId: number | null = null;
  resolveNote = '';

  ngOnInit(): void {
    this.load();
  }

  /** Anzahl der wartenden Meldungen (für die Überschrift). */
  get pendingCount(): number {
    return this.reports.filter(r => r.status === 'Pending').length;
  }

  /** Lädt immer alle Reports – gefiltert wird im Browser, damit die Zähler stimmen. */
  load(): void {
    this.loading = true;
    this.error = '';
    this.adminService.getReports().subscribe({
      next: reports => {
        this.reports = reports;
        this.loading = false;
        // Menü- und Reiter-Zähler mitziehen, z. B. nach Freigabe oder Ablehnung (#320)
        this.pendingReports.count.set(this.pendingCount);
      },
      error: () => { this.error = 'Reports konnten nicht geladen werden.'; this.loading = false; }
    });
  }

  get visible(): AdminReport[] {
    return this.filter === 'all' ? this.reports : this.reports.filter(r => r.status === this.filter);
  }

  count(filter: ReportFilter): number {
    return filter === 'all' ? this.reports.length : this.reports.filter(r => r.status === filter).length;
  }

  statusLabel(status: ReportStatus): string {
    switch (status) {
      case 'Pending':  return 'Wartet';
      case 'Approved': return 'Freigegeben';
      case 'Rejected': return 'Abgelehnt';
      default:         return 'Behoben';
    }
  }

  severityLabel(severity: string): string {
    switch (severity) {
      case 'High':   return 'Hoch';
      case 'Medium': return 'Mittel';
      default:       return 'Niedrig';
    }
  }

  // ── Status ändern ─────────────────────────────────────────────────────────

  setStatus(report: AdminReport, status: ReportStatus, note?: string): void {
    this.busyId = report.id;
    this.adminService.setReportStatus(report.id, status, note).subscribe({
      next: () => {
        this.busyId = null;
        this.resolvingId = null;
        this.resolveNote = '';
        this.load();
      },
      error: () => { this.error = 'Status konnte nicht gespeichert werden.'; this.busyId = null; }
    });
  }

  startResolve(report: AdminReport): void {
    this.resolvingId = report.id;
    this.resolveNote = '';
  }

  remove(report: AdminReport): void {
    if (!window.confirm('Diesen Report endgültig löschen? Ein angehängtes Foto wird mitgelöscht.')) return;
    this.busyId = report.id;
    this.adminService.deleteReport(report.id).subscribe({
      next: () => { this.reports = this.reports.filter(r => r.id !== report.id); this.busyId = null; },
      error: () => { this.error = 'Report konnte nicht gelöscht werden.'; this.busyId = null; }
    });
  }

  // ── Anpassen ──────────────────────────────────────────────────────────────

  /** Öffnet das Formular und lädt die Auswahllisten passend zum aktuellen Ziel. */
  startEdit(report: AdminReport): void {
    this.editingId = report.id;
    this.resolvingId = null;
    this.draft = {
      text: report.text,
      severity: report.severity,
      areaId: report.target.areaId || null,
      sectorId: report.target.type === 'sector' ? report.target.id : null,
      routeId: report.target.type === 'route' ? report.target.id : null
    };
    this.sectors = [];
    this.routes = [];

    if (this.areas.length === 0) {
      this.areasService.getAreas().subscribe({ next: areas => { this.areas = areas; } });
    }
    if (this.draft.areaId) this.loadSectors(this.draft.areaId);

    // Bei einer Route den Sektor nachschlagen, damit die Routenliste passt
    if (report.target.type === 'route') {
      this.areasService.getRouteById(report.target.id, 'french').subscribe({
        next: route => {
          if (!this.draft || this.editingId !== report.id) return;
          this.draft.sectorId = route.sectorId ?? null;
          if (route.sectorId) this.loadRoutes(route.sectorId);
        }
      });
    }
  }

  cancelEdit(): void {
    this.editingId = null;
    this.draft = null;
  }

  onAreaChange(): void {
    if (!this.draft) return;
    this.draft.sectorId = null;
    this.draft.routeId = null;
    this.sectors = [];
    this.routes = [];
    if (this.draft.areaId) this.loadSectors(this.draft.areaId);
  }

  onSectorChange(): void {
    if (!this.draft) return;
    this.draft.routeId = null;
    this.routes = [];
    if (this.draft.sectorId) this.loadRoutes(this.draft.sectorId);
  }

  /** Das genaueste gewählte Ziel gewinnt: Route vor Sektor vor Gebiet. */
  saveEdit(report: AdminReport): void {
    const d = this.draft;
    if (!d || !d.text.trim() || !d.areaId) return;

    const target = d.routeId ? { routeId: d.routeId }
                 : d.sectorId ? { sectorId: d.sectorId }
                 : { areaId: d.areaId };

    this.busyId = report.id;
    this.adminService.updateReport(report.id, { text: d.text.trim(), severity: d.severity, ...target }).subscribe({
      next: () => {
        this.busyId = null;
        this.cancelEdit();
        this.load();
      },
      error: () => { this.error = 'Änderungen konnten nicht gespeichert werden.'; this.busyId = null; }
    });
  }

  private loadSectors(areaId: number): void {
    this.areasService.getSectorsByArea(areaId).subscribe({ next: sectors => { this.sectors = sectors; } });
  }

  private loadRoutes(sectorId: number): void {
    this.areasService.getRoutesBySector(sectorId, 'french').subscribe({ next: routes => { this.routes = routes; } });
  }
}
