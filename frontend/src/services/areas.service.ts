import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { environment } from '../environments/environment';
import { fetchAllPages, PagedResponse } from './paging';
import { prepareImageForUpload } from '../app/shared/image-prepare';
import { SectorSun } from '../app/shared/sun';

export interface Area {
  id: number;
  name: string;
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
  /** Heute gesperrt? (nur in der Gebietsliste) */
  isClosed?: boolean;
  location?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  todayVisitors?: number;
  /** "Jetzt dort": Teilnehmer laufender Termine, die noch nicht ausgecheckt haben (#242). */
  nowVisitors?: number;
  todayAppointments?: number;
  /** Leute in den nächsten 7 Tagen nach Wiener Zeit, ab morgen – ohne heute (#239). */
  nextWeekVisitors?: number;
  /** Eingetragene Begehungen in diesem Gebiet (für „Beliebte Gebiete“). */
  ascentCount?: number;
  /** Teilnehmer aller vergangenen Termine in diesem Gebiet. */
  pastVisitors?: number;
  /** Termine in den nächsten 7 Tagen, ab morgen (#239). */
  nextWeekAppointments?: number;
  createdAtUtc?: string;
  /** Ø-Rang der Routen (höher = schwerer), null ohne Routen mit Grad (#360). */
  averageRank?: number | null;
  /** Ø-Grad in der angefragten Skala (#360). */
  averageGrade?: string | null;
  /** Routen je Gradbereich, französisch: "5" = 5a bis 5c+ (#360). */
  gradeGroups?: GradeGroup[];
}

/** Anzahl Routen in einem Gradbereich (#360). */
export interface GradeGroup {
  group: string;
  count: number;
}

/** Reihenfolge der Gebietsliste (#360): leicht → schwer (Standard), schwer → leicht, A–Z. */
export type AreaSort = 'easy' | 'hard' | 'name';


export interface Sector {
  id: number;
  name: string;
  description?: string | null;
  /** Reihenfolge von links nach rechts (#370). */
  position?: number;
  /** Fläche auf dem Gebietsfoto, Punkte [x, y] relativ zum Foto (0–1); null = automatisch (#370). */
  overview?: number[][] | null;
  /** Blickrichtung der Wand in Grad (0 = Nord, 180 = Süd) für die Sonnenzeiten (#323). */
  orientationDegrees?: number | null;
}

export interface ClimbingRoute {
  id: number;
  sectorId: number;
  sectorName?: string | null;
  /** Nur bei der Routensuche (GET /api/routes) dabei. */
  areaId?: number | null;
  /** Nur bei der Routensuche (GET /api/routes) dabei. */
  areaName?: string | null;
  name: string;
  grade?: string | null;
  lengthMeters?: number | null;
  style?: string | null;
  description?: string | null;
  /** Route ist auf einem Wandfoto eingezeichnet (#317). */
  hasTopoLine?: boolean;
  /** Wandfoto, auf dem die Route eingezeichnet ist – nur bei GET /api/routes/{id} dabei (#306). */
  topoImageId?: number | null;
  /** Höchster Schweregrad der freigegebenen Warnungen an der Route, sonst null (#317). */
  warningSeverity?: 'Low' | 'Medium' | 'High' | null;
  /** Geschaffte Begehungen (Rotpunkt/Flash/Onsight) – bei Routen-Detail und Sektorliste (#325). */
  ascentCount?: number;
  /** Datum der letzten geschafften Begehung ("yyyy-MM-dd"), sonst null (#325). */
  lastAscentDate?: string | null;
  /** Eine der meistbegangenen Routen des Sektors – nur in der Sektorliste (#325). */
  popular?: boolean;
}

/** Klassiker eines Gebiets: meistbegangene Route (GET /api/areas/{id}/classics, #325). */
export interface AreaClassic {
  id: number;
  name: string;
  sectorId: number;
  sectorName: string;
  grade: string | null;
  ascentCount: number;
  lastAscentDate: string;
}

/** Suche und Filter der Seite „Routen" (#227, #240). null bzw. '' = Filter nicht gesetzt. */
export interface RouteFilter {
  search: string;
  /** Französischer Grad, z. B. "6a". */
  minGrade: string | null;
  maxGrade: string | null;
  style: string | null;
  /** Meter. */
  minLength: number | null;
  maxLength: number | null;
}

/** Worauf sich ein Safety-Report bezieht (#224). */
export type ReportTargetType = 'area' | 'sector' | 'route';

export interface ReportTarget {
  type: ReportTargetType;
  id: number;
  name: string;
  /** Gebiet des Ziels – für Links im Frontend. */
  areaId: number;
  /** "Gebiet › Sektor › Route" */
  path: string;
}

/**
 * Ein Safety-Report in der öffentlichen Ansicht (#224): freigegebene Warnungen sowie die
 * eigenen, noch wartenden Meldungen (status "Pending", isOwn true). Ohne Verfasser.
 */
export interface SafetyReport {
  id: number;
  text: string;
  severity: string;
  status: string;
  photoUrl?: string | null;
  createdAtUtc?: string | null;
  reviewedAtUtc?: string | null;
  isOwn?: boolean;
  target?: ReportTarget;
}

/** Neue Meldung: genau eines von areaId, sectorId oder routeId. */
export interface ReportCreateRequest {
  areaId?: number;
  sectorId?: number;
  routeId?: number;
  text: string;
  severity: string;
  photoUrl?: string | null;
}

export interface Appointment {
  id: number;
  areaId?: number;
  createdByUserId?: number;
  title: string;
  date?: string | null;
  meetingPoint?: string | null;
  description?: string | null;
  minParticipants?: number | null;
  maxParticipants?: number | null;
  participantCount?: number;
  /** Ob der eingeloggte User an diesem Termin teilnimmt (kommt von der Terminliste). */
  isSubscribed?: boolean;
  /** Kommt von /upcoming und /me mit, damit das Gebiet nicht extra geladen werden muss. */
  areaName?: string | null;
  areaLocation?: string | null;
  /** Nur bei /me: true, wenn der eingeloggte User den Termin erstellt hat. */
  isCreator?: boolean;
  /** Läuft gerade: gestartet und noch derselbe Tag in Wien (#242). */
  isRunning?: boolean;
  /** Teilnehmer, die noch nicht ausgecheckt haben (#242). */
  presentCount?: number;
  /** Der eingeloggte User hat bei diesem Termin schon ausgecheckt (#242). */
  isCheckedOut?: boolean;
}

/** Vergangene Session aus GET /api/users/me/sessions (#242) – Kopie eines gelöschten Termins. */
export interface ClimbingSession {
  id: number;
  title: string;
  areaId: number;
  areaName: string;
  date: string;
  meetingPoint: string | null;
  description: string | null;
  participantCount: number;
  participants: string[];
  averageGrade: string | null;
  wasCreator: boolean;
  checkedOut: boolean;
}

/** Teilnehmer eines Termins (aus GET /api/appointments/{id}). */
export interface AppointmentParticipant {
  userId: number;
  username: string;
  comment: string | null;
  /** Hat bei einem laufenden Termin schon ausgecheckt (#242). */
  checkedOut?: boolean;
}

/** Antwort von GET /api/appointments/{id}: Termin mit Teilnehmern und Durchschnittsgrad. */
export interface AppointmentDetail {
  id: number;
  areaId: number;
  createdByUserId: number;
  title: string;
  date: string | null;
  meetingPoint: string | null;
  description: string | null;
  minParticipants: number | null;
  maxParticipants: number | null;
  participantCount: number;
  /** Noch nicht ausgecheckt (#242). */
  presentCount?: number;
  /** Läuft gerade (#242). */
  isRunning?: boolean;
  /** Durchschnitt der besten Grade aller Teilnehmer, in der angefragten Skala. */
  averageGrade: string | null;
  participants: AppointmentParticipant[];
}

/** Antwort von GET /api/routes/{id}/community-grade. */
/** Stimmen für einen Grad (#357). */
export interface GradeVote {
  grade: string;
  rank: number;
  votes: number;
}

export interface CommunityGrade {
  /** null, solange noch niemand einen Grad abgegeben hat. */
  communityGrade: string | null;
  voteCount: number;
  /** Stimmen pro Grad, leicht → schwer (#357). Fehlt bei älteren Backends. */
  distribution?: GradeVote[];
}

export interface AppointmentCreateRequest {
  title: string;
  date: string;
  meetingPoint?: string | null;
  description?: string | null;
  minParticipants?: number | null;
  maxParticipants?: number | null;
}

export interface AppointmentUpdateRequest {
  title: string;
  date: string;
  meetingPoint?: string | null;
  description?: string | null;
  minParticipants?: number | null;
  maxParticipants?: number | null;
}

export interface ProgressEntry {
  id: number;
  userId?: number;
  routeId?: number;
  route?: ClimbingRoute | null;
  status: string;
  climbingStyle: string;
  attempts: number;
  notes?: string | null;
  date: string;
  subjectiveGrade?: string | null;
  subjectiveGradeComment?: string | null;
  createdAtUtc?: string | null;
}

export interface ProgressCreateRequest {
  routeId: number;
  status: string;
  climbingStyle: string;
  attempts: number;
  notes?: string | null;
  date: string;
  subjectiveGrade?: string | null;
  subjectiveGradeComment?: string | null;
}

export interface ProgressUpdateRequest {
  status: string;
  climbingStyle: string;
  attempts: number;
  notes?: string | null;
  date: string;
  subjectiveGrade?: string | null;
  subjectiveGradeComment?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AreasService {

  private apiUrl = `${environment.apiUrl}/api`;

  constructor(private http: HttpClient) {}

  // ── Gebiete ────────────────────────────────────────────────────────────────

  /** Alle Gebiete (lädt alle Seiten nach). */
  getAreas(search?: string, sort: AreaSort = 'easy', scale = 'french'): Observable<Area[]> {
    const params = new URLSearchParams({ sort, scale });
    if (search) params.set('search', search);
    return fetchAllPages<Area>(this.http, `${this.apiUrl}/areas?${params}`);
  }

  getAreaById(id: number): Observable<Area> {
    return this.http.get<Area>(`${this.apiUrl}/areas/${id}`);
  }

  /** Sonnenzeiten eines Sektors für heute sowie 21.6. und 21.12. (#323). */
  getSectorSun(sectorId: number): Observable<SectorSun> {
    return this.http.get<SectorSun>(`${this.apiUrl}/sectors/${sectorId}/sun`);
  }

  getSectorsByArea(areaId: number): Observable<Sector[]> {
    return this.http.get<Sector[]>(`${this.apiUrl}/areas/${areaId}/sectors`);
  }

  /**
   * Gebiets-Explorer (#370, nur Admin): Fläche eines Sektors auf dem Gebietsfoto und seine
   * Position von links nach rechts. points = null löscht die Fläche.
   */
  setSectorOverview(sectorId: number, points: number[][] | null, position?: number): Observable<Sector> {
    return this.http.put<Sector>(`${this.apiUrl}/sectors/${sectorId}/overview`, { points, position: position ?? null });
  }

  getAppointmentsByArea(areaId: number, all = false): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.apiUrl}/areas/${areaId}/appointments?all=${all}`);
  }

  createAppointment(areaId: number, appointment: AppointmentCreateRequest): Observable<Appointment> {
    return this.http.post<Appointment>(
      `${this.apiUrl}/areas/${areaId}/appointments`,
      appointment
    );
  }

  updateAppointment(id: number, appointment: AppointmentUpdateRequest): Observable<Appointment> {
    return this.http.put<Appointment>(`${this.apiUrl}/appointments/${id}`, appointment);
  }

  deleteAppointment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/appointments/${id}`);
  }

  /** Nächste Termine über alle Gebiete in einer einzigen Anfrage. */
  getUpcomingAppointments(limit = 10): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.apiUrl}/appointments/upcoming?limit=${limit}`);
  }

  /**
   * Alle Termine in einem Zeitraum (für den Kalender, #230), inkl. Teilnehmerzahl.
   * from/to werden als UTC-Zeitpunkte gesendet, weil Termine in UTC gespeichert sind (#198).
   * Liefert auch vergangene Termine; `from` zählt dazu, `to` nicht mehr (#298).
   * Das Backend erlaubt höchstens 62 Tage pro Anfrage – ein Monatsraster passt locker hinein.
   */
  getAppointmentsInRange(from: Date, to: Date): Observable<Appointment[]> {
    const url = `${this.apiUrl}/appointments?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;
    return this.http.get<Appointment[]>(url);
  }

  /** Eigene Termine (erstellt oder beigetreten). Mit all=true auch vergangene. */
  getMyAppointments(all = false): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.apiUrl}/appointments/me?all=${all}`);
  }

  // ── Routen ─────────────────────────────────────────────────────────────────

  getRoutesBySector(sectorId: number, scale: string): Observable<ClimbingRoute[]> {
    return this.http.get<ClimbingRoute[]>(`${this.apiUrl}/sectors/${sectorId}/routes?scale=${scale}`);
  }

  /**
   * Routen suchen und filtern (lädt alle Seiten nach). Leere Felder werden nicht mitgeschickt.
   * Grade im Filter sind immer französisch; die Antwort kommt in `scale` (#240).
   */
  searchRoutes(filter: RouteFilter, scale = 'french'): Observable<ClimbingRoute[]> {
    const params = new URLSearchParams();
    if (filter.search)             params.set('search', filter.search);
    if (filter.minGrade)           params.set('minGrade', filter.minGrade);
    if (filter.maxGrade)           params.set('maxGrade', filter.maxGrade);
    if (filter.style)              params.set('style', filter.style);
    if (filter.minLength !== null) params.set('minLength', String(filter.minLength));
    if (filter.maxLength !== null) params.set('maxLength', String(filter.maxLength));
    params.set('scale', scale);
    return fetchAllPages<ClimbingRoute>(this.http, `${this.apiUrl}/routes?${params}`);
  }

  /** Alle Stile, die bei Routen vorkommen – für die Stil-Auswahl im Filter (#240). */
  getRouteStyles(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/routes/styles`);
  }

  /** Gesamtanzahl der Routen – fragt nur eine Seite mit einem Eintrag ab und liest `total`. */
  getRouteCount(): Observable<number> {
    return this.http.get<PagedResponse<ClimbingRoute>>(`${this.apiUrl}/routes?pageSize=1`).pipe(
      map(r => r.total)
    );
  }

  getRouteById(id: number, scale = 'french'): Observable<ClimbingRoute> {
    return this.http.get<ClimbingRoute>(`${this.apiUrl}/routes/${id}?scale=${scale}`);
  }

  /** Klassiker eines Gebiets (#325); leer, wenn keine Route genug Begehungen hat. */
  getAreaClassics(areaId: number, scale = 'french'): Observable<AreaClassic[]> {
    return this.http.get<AreaClassic[]>(`${this.apiUrl}/areas/${areaId}/classics?scale=${scale}`);
  }

  getCommunityGrade(routeId: number, scale = 'french'): Observable<CommunityGrade> {
    return this.http.get<CommunityGrade>(`${this.apiUrl}/routes/${routeId}/community-grade?scale=${scale}`);
  }

  // ── Safety Reports (#224) ──────────────────────────────────────────────────

  /** Warnungen bei einer Route: zur Route, ihrem Sektor und dem Gebiet. */
  getRouteReports(routeId: number): Observable<SafetyReport[]> {
    return this.http.get<SafetyReport[]>(`${this.apiUrl}/routes/${routeId}/reports`);
  }

  /** Warnungen im Gebiet: zum Gebiet, seinen Sektoren und Routen. */
  getAreaReports(areaId: number): Observable<SafetyReport[]> {
    return this.http.get<SafetyReport[]>(`${this.apiUrl}/areas/${areaId}/reports`);
  }

  /** Neue Meldung – wartet danach auf die Prüfung durch das Team. */
  createReport(data: ReportCreateRequest): Observable<SafetyReport> {
    return this.http.post<SafetyReport>(`${this.apiUrl}/reports`, data);
  }

  // ── Upload ─────────────────────────────────────────────────────────────────

  /**
   * Lädt ein Bild hoch. Vorher wird es im Browser verkleinert und ohne Metadaten
   * (GPS-Daten) neu gespeichert (#235) – das gilt so für alle Uploads der App.
   */
  uploadImage(file: File): Observable<{ url: string }> {
    return from(prepareImageForUpload(file)).pipe(
      switchMap(prepared => {
        const form = new FormData();
        form.append('file', prepared);
        return this.http.post<{ url: string }>(`${this.apiUrl}/upload`, form);
      })
    );
  }

  // ── Appointments Subscribe ──────────────────────────────────────────────────

  subscribeToAppointment(id: number, comment?: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/appointments/${id}/subscribe`, { comment: comment ?? null });
  }

  /** Bei einem laufenden Termin auschecken (#242). */
  checkoutFromAppointment(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/appointments/${id}/checkout`, null);
  }

  /** Eigene vergangene Sessions, neueste zuerst (#242). */
  getMySessions(scale = 'french'): Observable<ClimbingSession[]> {
    return this.http.get<ClimbingSession[]>(`${this.apiUrl}/users/me/sessions?scale=${scale}`);
  }

  unsubscribeFromAppointment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/appointments/${id}/subscribe`);
  }

  getAppointmentById(id: number, scale = 'french'): Observable<AppointmentDetail> {
    return this.http.get<AppointmentDetail>(`${this.apiUrl}/appointments/${id}?scale=${scale}`);
  }

  // ── Progress ───────────────────────────────────────────────────────────────

  /** Alle eigenen Begehungen (lädt alle Seiten nach). */
  getMyProgress(): Observable<ProgressEntry[]> {
    return fetchAllPages<ProgressEntry>(this.http, `${this.apiUrl}/progress/me`);
  }

  getProgressById(id: number): Observable<ProgressEntry> {
    return this.http.get<ProgressEntry>(`${this.apiUrl}/progress/${id}`);
  }

  createProgress(data: ProgressCreateRequest): Observable<ProgressEntry> {
    return this.http.post<ProgressEntry>(`${this.apiUrl}/progress`, data);
  }

  updateProgress(id: number, data: ProgressUpdateRequest): Observable<ProgressEntry> {
    return this.http.put<ProgressEntry>(`${this.apiUrl}/progress/${id}`, data);
  }

  deleteProgress(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/progress/${id}`);
  }
}
