import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, of, throwError } from 'rxjs';
import { environment } from '../environments/environment';
import { SKIP_ERROR_TOAST } from '../app/interceptors/error.interceptor';
import { Appointment, Area, ClimbingRoute, ReportTarget, Sector } from './areas.service';
import { AreaOverviewItem } from '../app/shared/area-overview';

/** Admin-Kennzahlen (GET /api/admin/stats, #327) – nur Summen, keine Personendaten. */
export interface AdminStats {
  totals: { users: number; areas: number; sectors: number; routes: number; ascents: number };
  /** 12 Monate, ältester zuerst; month im Format "yyyy-MM". */
  monthly: { month: string; newUsers: number; ascents: number; sessions: number; participants: number }[];
  topRoutes: AdminStatsTopItem[];
  topAreas: AdminStatsTopItem[];
  openWork: { pendingReports: number; openModerationCases: number; unreadFeedback: number };
  topos: { routesWithLine: number; routesTotal: number; topoImages: number };
}

/** Eintrag der Top-Listen: Route bzw. Gebiet mit Anzahl Begehungen. */
export interface AdminStatsTopItem {
  id: number;
  name: string;
  /** Nur bei Routen: Name des Gebiets. */
  areaName: string | null;
  count: number;
}

/** Zustand des Mailversands (GET /api/health/mail, #427). */
export interface MailHealth {
  status: 'ok' | 'warnung' | 'gestört';
  /** Grund-Code bei warnung/gestört, z. B. "kein_schluessel". */
  grund: string | null;
  geprueftUm: string;
}

/** Verständlicher Text zu den Grund-Codes aus der OpenSpec (mail-auffangnetz). */
const MAIL_GRUND_TEXT: Record<string, string> = {
  kein_schluessel:          'Auf dem Server ist kein Brevo-Schlüssel eingetragen.',
  schluessel_abgelehnt:     'Brevo lehnt den Schlüssel ab – er ist abgelaufen oder wurde gelöscht.',
  brevo_nicht_erreichbar:   'Brevo ist gerade nicht erreichbar.',
  versand_fehlgeschlagen:   'Die letzte E-Mail konnte nicht verschickt werden.',
  schluessel_laeuft_bald_ab: 'Seit 80 Tagen wurde keine E-Mail verschickt – Brevo schaltet den Schlüssel nach 90 Tagen ohne Nutzung ab.'
};

/**
 * Hinweis für den Admin-Bereich: null bei "ok", sonst Art und Text.
 * Unbekannte Grund-Codes bekommen einen allgemeinen Text, damit nie ein leerer Hinweis erscheint.
 */
export function mailHinweis(health: MailHealth | null): { art: 'gestört' | 'warnung'; text: string } | null {
  if (!health || health.status === 'ok') return null;
  const grund = (health.grund && MAIL_GRUND_TEXT[health.grund]) || 'Der Mailversand meldet ein Problem.';
  return health.status === 'warnung'
    ? { art: 'warnung', text: `Mailversand: Schlüssel läuft bald ab. ${grund}` }
    : { art: 'gestört', text: `Mailversand gestört – neue Konten können ihre E-Mail nicht bestätigen. ${grund}` };
}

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
  /** Wer das Gebiet erschlossen hat bzw. betreut (#318) – keine Kletterführer. */
  developedBy?: string | null;
  /** Sperre (#350): Grund, ab/bis als "YYYY-MM-DD" (jeweils inklusive, leer = offen). */
  closureReason?: string | null;
  closedFrom?: string | null;
  closedUntil?: string | null;
}

/** Formulardaten zum Anlegen oder Bearbeiten eines Sektors. */
export interface SectorSaveRequest {
  name: string;
  description?: string | null;
  /** Blickrichtung der Wand in Grad (0–359) für die Sonnenzeiten (#323); null = unbekannt. */
  orientationDegrees?: number | null;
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
  /** false = E-Mail-Adresse noch nicht bestätigt (#469). */
  emailConfirmed?: boolean;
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

  // ── Gebietsübersicht (#463) ────────────────────────────────────────────────

  /** Alle Gebiete mit Sektor-/Routenanzahl und fehlenden Infos (nur Admin). */
  /** Kennzahlen für den Reiter „Übersicht“ (#327); Fehler zeigt die Übersicht selbst an. */
  getStats(): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${this.api}/admin/stats`, {
      context: new HttpContext().set(SKIP_ERROR_TOAST, true)
    });
  }

  getAreaOverview(): Observable<AreaOverviewItem[]> {
    return this.http.get<AreaOverviewItem[]>(`${this.api}/admin/areas/overview`);
  }

  // ── Mailversand (#427) ─────────────────────────────────────────────────────

  /**
   * Zustand des Mailversands. Das Backend antwortet bei Störung mit 503 – der Inhalt ist trotzdem
   * der Status, deshalb wird er hier aus der Fehlerantwort geholt statt als Fehler weitergereicht.
   */
  getMailHealth(): Observable<MailHealth> {
    return this.http.get<MailHealth>(`${this.api}/health/mail`, {
      // 503 heißt hier „Mailversand gestört“, nicht „Server weg“ – kein allgemeiner Fehler-Toast
      context: new HttpContext().set(SKIP_ERROR_TOAST, true)
    }).pipe(
      catchError((err: HttpErrorResponse) =>
        err.status === 503 && err.error?.status ? of(err.error as MailHealth) : throwError(() => err))
    );
  }

  // ── Benutzer und Rollen (#237) ─────────────────────────────────────────────

  /** Alle Benutzer mit Rolle (nur Admin). */
  getUsersWithRoles(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.api}/admin/users`);
  }

  /** Admin-Rechte vergeben ("admin") oder entziehen ("user"). Wirkt im Backend sofort. */
  /** Bestätigungsmail an ein unbestätigtes Konto erneut senden (#469). Fehler kommen mit Meldung zurück (409, 429, 503). */
  resendConfirmation(id: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/admin/users/${id}/resend-confirmation`, null, {
      context: new HttpContext().set(SKIP_ERROR_TOAST, true)
    });
  }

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
