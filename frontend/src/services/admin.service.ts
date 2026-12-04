import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { Appointment, Area, ClimbingRoute, ReportTarget, Sector } from './areas.service';

/** Formulardaten zum Anlegen oder Bearbeiten eines Gebiets. */
export interface AreaSaveRequest {
  name: string;
  location?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  /** Ohne Koordinaten erscheint das Gebiet nicht auf der Karte. */
  latitude?: number | null;
  longitude?: number | null;
  /** Gebietsinfos (#349), alle optional. */
  approach?: string | null;
  parking?: string | null;
  /** Ausrichtung mit Sonne/Schatten, z. B. "Süd – Sonne ab Mittag". */
  orientation?: string | null;
  rock?: string | null;
  /** Sperre (#350): Grund, ab/bis als "YYYY-MM-DD" (jeweils inklusive, leer = offen). */
  closureReason?: string | null;
  closedFrom?: string | null;
  closedUntil?: string | null;
}

/** Formulardaten zum Anlegen oder Bearbeiten eines Sektors. */
export interface SectorSaveRequest {
  name: string;
  description?: string | null;
}

/** Formulardaten zum Anlegen oder Bearbeiten einer Route. Der Grad ist immer französisch. */
export interface RouteSaveRequest {
  name: string;
  grade: string;
  style?: string | null;
  lengthMeters?: number | null;
  description?: string | null;
}

/** Was beim Entfernen der Beispieldaten gelöscht wird bzw. wurde (#315). */
export interface DemoDataSummary {
  areas: number;
  sectors: number;
  routes: number;
  progresses: number;
  appointments: number;
  feedback: number;
  reports: number;
  areaNames: string[];
  keptAreaNames: string[];
}

/** Status eines Safety-Reports (#224). */
export type ReportStatus = 'Pending' | 'Approved' | 'Rejected' | 'Resolved';

/** Ein Safety-Report, wie ihn GET /api/reports für die Prüfung im Admin-Bereich liefert. */
export interface AdminReport {
  id: number;
  /** Null, wenn das Konto gelöscht wurde – die Warnung bleibt trotzdem (#316). */
  userId: number | null;
  areaId?: number | null;
  sectorId?: number | null;
  routeId?: number | null;
  text: string;
  photoUrl?: string | null;
  severity: string;
  status: ReportStatus;
  createdAtUtc: string;
  reviewedAtUtc?: string | null;
  resolvedAtUtc?: string | null;
  resolutionNote?: string | null;
  user?: { id: number; username: string } | null;
  target: ReportTarget;
}

/** Änderungen des Admins vor der Freigabe: genau eines von areaId, sectorId oder routeId. */
export interface ReportUpdateRequest {
  text: string;
  severity: string;
  areaId?: number | null;
  sectorId?: number | null;
  routeId?: number | null;
}

/** Rolle eines Benutzers. */
export type UserRole = 'admin' | 'user';

/** Ein Benutzer in der Admin-Liste (GET /api/admin/users, #237). */
export interface AdminUser {
  id: number;
  username: string;
  role: UserRole;
  /** "YYYY-MM-DD" */
  memberSince?: string;
}

/** Ein Termin in der Admin-Liste (GET /api/admin/appointments, #223) – zusätzlich mit Ersteller. */
export interface AdminAppointment extends Appointment {
  createdByUserId: number;
  createdByUsername: string;
}

/**
 * Schreibende Admin-Aktionen (anlegen, bearbeiten, löschen) und die Report-Liste.
 * Lesen von Gebieten, Sektoren und Routen läuft über den AreasService – hier gibt es
 * dafür bewusst keine eigenen Methoden, damit es nur eine Stelle pro Anfrage gibt.
 */
@Injectable({
  providedIn: 'root'
})
export class AdminService {

  private api = environment.apiUrl + '/api';

  constructor(private http: HttpClient) {}

  // ── Gebiete ────────────────────────────────────────────────────────────────

  createArea(data: AreaSaveRequest): Observable<Area> {
    return this.http.post<Area>(`${this.api}/areas`, data);
  }

  updateArea(id: number, data: AreaSaveRequest): Observable<Area> {
    return this.http.put<Area>(`${this.api}/areas/${id}`, data);
  }

  deleteArea(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/areas/${id}`);
  }

  // ── Sektoren ───────────────────────────────────────────────────────────────

  createSector(areaId: number, data: SectorSaveRequest): Observable<Sector> {
    return this.http.post<Sector>(`${this.api}/areas/${areaId}/sectors`, data);
  }

  updateSector(id: number, data: SectorSaveRequest): Observable<Sector> {
    return this.http.put<Sector>(`${this.api}/sectors/${id}`, data);
  }

  deleteSector(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/sectors/${id}`);
  }

  // ── Routen ─────────────────────────────────────────────────────────────────

  createRoute(sectorId: number, data: RouteSaveRequest): Observable<ClimbingRoute> {
    return this.http.post<ClimbingRoute>(`${this.api}/sectors/${sectorId}/routes`, data);
  }

  updateRoute(id: number, data: RouteSaveRequest): Observable<ClimbingRoute> {
    return this.http.put<ClimbingRoute>(`${this.api}/routes/${id}`, data);
  }

  deleteRoute(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/routes/${id}`);
  }

  // ── Reports ────────────────────────────────────────────────────────────────

  /** Alle Reports, optional nur mit einem Status. Wartende kommen zuerst. */
  getReports(status?: ReportStatus): Observable<AdminReport[]> {
    const query = status ? `?status=${status}` : '';
    return this.http.get<AdminReport[]>(`${this.api}/reports${query}`);
  }

  /** Text, Schweregrad und Zuordnung anpassen (#224). */
  updateReport(id: number, data: ReportUpdateRequest): Observable<void> {
    return this.http.put<void>(`${this.api}/reports/${id}`, data);
  }

  /** Freigeben, ablehnen, als behoben schließen (mit Notiz) oder zurück auf wartend. */
  setReportStatus(id: number, status: ReportStatus, note?: string | null): Observable<void> {
    return this.http.put<void>(`${this.api}/reports/${id}/status`, { status, note: note ?? null });
  }

  /** Report endgültig löschen, samt Foto. */
  deleteReport(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/reports/${id}`);
  }

  // ── Benutzer und Rollen (#237) ─────────────────────────────────────────────

  /** Alle Benutzer mit Rolle (nur Admin). */
  getUsersWithRoles(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.api}/admin/users`);
  }

  /** Admin-Rechte vergeben ("admin") oder entziehen ("user"). Wirkt im Backend sofort. */
  setUserRole(id: number, role: UserRole): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.api}/admin/users/${id}/role`, { role });
  }

  // ── Termine (#223) ─────────────────────────────────────────────────────────

  /**
   * Alle Termine aller User für den Admin-Bereich, ohne Obergrenze und mit Ersteller.
   * Standardmäßig nur kommende; mit all=true auch vergangene.
   * Bearbeiten und Löschen laufen über den AreasService (gleiche Endpoints wie für User).
   */
  getAdminAppointments(all = false): Observable<AdminAppointment[]> {
    return this.http.get<AdminAppointment[]>(`${this.api}/admin/appointments?all=${all}`);
  }

  // ── Backup ─────────────────────────────────────────────────────────────────

  /** Lädt Datenbank und Bilder als ZIP (nur Admin, #236). Als Blob, weil es eine Datei ist. */
  /** Vorschau: welche erfundenen Beispieldaten würden entfernt (#315)? */
  previewDemoData(): Observable<DemoDataSummary> {
    return this.http.get<DemoDataSummary>(`${this.api}/admin/demo-data`);
  }

  /** Erfundene Beispieldaten entfernen – gibt zurück, was gelöscht wurde. */
  removeDemoData(): Observable<DemoDataSummary> {
    return this.http.delete<DemoDataSummary>(`${this.api}/admin/demo-data`);
  }

  downloadBackup(): Observable<Blob> {
    return this.http.get(`${this.api}/admin/backup`, { responseType: 'blob' });
  }
}
