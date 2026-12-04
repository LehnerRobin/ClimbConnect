import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay, tap } from 'rxjs/operators';
import { environment } from '../environments/environment';
import { AuthService } from './auth.service';
import { ClimbingDay } from '../app/user-profile/climbing-days';

/** Besuche eines Users in einem Gebiet (visits = Anzahl verschiedener Klettertage). */
export interface AreaVisit {
  areaId: number;
  areaName: string;
  visits: number;
}

/** Ein Balken der Grad-Pyramide (#356): Routen eines Grades nach bester Begehung. */
export interface GradePyramidRow {
  grade: string;
  rank: number;
  total: number;
  onsight: number;
  flash: number;
  redpoint: number;
}

/** Gekletterte Routen nach bester Begehungsart (#356). */
export interface StyleSplit {
  onsight: number;
  flash: number;
  redpoint: number;
}

/** Offenes Projekt: Route mit Projekt-Eintrag, noch nicht geklettert (#356). */
export interface ProjectRoute {
  routeId: number;
  routeName: string;
  grade: string | null;
  areaId: number;
  areaName: string;
  attempts: number;
  /** yyyy-MM-dd */
  lastTried: string;
}

export interface UserStats {
  totalClimbed: number;
  openProjects: number;
  /** Gebiet mit den meisten Besuchen, bei Gleichstand mehrere mit Komma getrennt. */
  favoriteArea: string | null;
  /** Grad-Entwicklung pro Klettertag (#253), nach Datum sortiert. */
  climbingDays: ClimbingDay[];
  /** Sortiert nach Besuchen, das meistbesuchte Gebiet zuerst. */
  areaVisits: AreaVisit[];
  /** Schwerster Grad zuerst (#356). Fehlt bei älteren Backends. */
  gradePyramid?: GradePyramidRow[];
  styleSplit?: StyleSplit;
  projectRoutes?: ProjectRoute[];
}

export interface UserListItem {
  id: number;
  username: string;
  memberSince: string;
}

export interface PublicProfile {
  id: number;
  username: string;
  memberSince: string;
  recentAscents: {
    routeName: string;
    grade: string;
    area: string;
    date: string;
    status: string;
  }[];
}

/** Eigenes Profil (GET /api/users/me). */
export interface MyProfile {
  id: number;
  username: string;
  email: string;
  role: string;
  bio: string | null;
  preferredGradeScale: string | null;
  memberSince: string;
}

/** Antwort nach dem Speichern des Profils (PUT /api/users/me/profile) – ohne memberSince. */
export type MyProfileUpdateResponse = Omit<MyProfile, 'memberSince'>;

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private apiUrl = environment.apiUrl;

  /** Gemerkte Gradskala und der Token, für den sie geladen wurde (anderer User → neu laden). */
  private preferredScale$: Observable<string> | null = null;
  private preferredScaleToken: string | null = null;

  constructor(private http: HttpClient, private authService: AuthService) {}

  /**
   * Bevorzugte Gradskala des eingeloggten Users ("french", "uiaa" oder "american").
   * Wird nur einmal vom Server geladen und danach gemerkt; ohne Login immer "french".
   */
  getPreferredScale(): Observable<string> {
    const token = this.authService.getToken();
    if (!token) return of('french');

    if (!this.preferredScale$ || this.preferredScaleToken !== token) {
      this.preferredScaleToken = token;
      this.preferredScale$ = this.getMe().pipe(
        map(me => me.preferredGradeScale ?? 'french'),
        // Ohne Profil trotzdem weitermachen – Grade werden dann französisch angezeigt
        catchError(() => of('french')),
        shareReplay(1)
      );
    }
    return this.preferredScale$;
  }

  /// Eigenes Profil abrufen (GET /api/users/me)
  getMe(): Observable<MyProfile> {
    return this.http.get<MyProfile>(`${this.apiUrl}/api/users/me`);
  }

  /// Profil aktualisieren (PUT /api/users/me/profile)
  updateProfile(profile: { bio: string | null; preferredGradeScale: string | null }) {
    return this.http.put<MyProfileUpdateResponse>(`${this.apiUrl}/api/users/me/profile`, profile).pipe(
      // Gemerkte Gradskala sofort aktualisieren, damit andere Seiten die neue Skala verwenden
      tap(data => {
        this.preferredScale$     = of(data?.preferredGradeScale ?? profile.preferredGradeScale ?? 'french');
        this.preferredScaleToken = this.authService.getToken();
      })
    );
  }

  /// Statistiken + Grad-Entwicklung (GET /api/users/{id}/stats)
  getStats(userId: number, scale = 'french') {
    return this.http.get<UserStats>(`${this.apiUrl}/api/users/${userId}/stats?scale=${scale}`);
  }

  /// Öffentliches Profil eines anderen Users (GET /api/users/{id}/profile)
  getPublicProfile(userId: number, scale = 'french') {
    return this.http.get<PublicProfile>(`${this.apiUrl}/api/users/${userId}/profile?scale=${scale}`);
  }

  /// Passwort ändern (PUT /api/users/me/password)
  changePassword(currentPassword: string, newPassword: string) {
    return this.http.put(`${this.apiUrl}/api/users/me/password`, { currentPassword, newPassword });
  }

  /// Eigenes Konto mit allen Daten löschen (DELETE /api/users/me, #232) – Passwort als Bestätigung
  deleteAccount(password: string) {
    return this.http.delete<void>(`${this.apiUrl}/api/users/me`, { body: { password } });
  }

  /// Öffentliche User-Liste abrufen (GET /api/users)
  getUsers() {
    return this.http.get<UserListItem[]>(`${this.apiUrl}/api/users`);
  }
}
