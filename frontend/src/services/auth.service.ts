import { clearOfflineData } from '../app/offline/offline.service';
import { Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../environments/environment';
import { SKIP_ERROR_TOAST, SKIP_FORBIDDEN_REDIRECT } from '../app/interceptors/error.interceptor';

interface JwtPayload {
  exp?: number;
  role?: string;
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string;
  sub?: string;
  nameid?: string;
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'?: string;
  email?: string;
  username?: string;
}

/** Daten für die Registrierung (POST /api/auth/register). */
export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

/** Antwort von Login und Registrierung: JWT plus die wichtigsten User-Daten. */
export interface AuthResponse {
  token: string;
  id: number;
  username: string;
  email: string;
  role: string;
}

/** Antwort der Registrierung, wenn die E-Mail-Adresse erst bestätigt werden muss (#243). */
export interface PendingConfirmation {
  confirmationRequired: true;
  email: string;
  /** false, wenn der Versand gerade fehlgeschlagen ist – dann "erneut senden" anbieten. */
  emailSent: boolean;
}

/** Registrierung: entweder gleich angemeldet oder Bestätigung per E-Mail nötig. */
export type RegisterResponse = AuthResponse | PendingConfirmation;

/** true, wenn nach der Registrierung erst die E-Mail bestätigt werden muss. */
export function needsConfirmation(response: RegisterResponse): response is PendingConfirmation {
  return (response as PendingConfirmation).confirmationRequired === true;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly tokenKey = 'token';
  private readonly apiUrl = `${environment.apiUrl}/api/auth`;

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<AuthResponse> {
    // 403 heißt hier "E-Mail noch nicht bestätigt" (#243) – die Login-Seite zeigt das selbst an
    const context = new HttpContext().set(SKIP_FORBIDDEN_REDIRECT, true);
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, password }, { context }).pipe(
      tap(response => this.saveToken(response))
    );
  }

  register(user: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.apiUrl}/register`, user).pipe(
      tap(response => { if (!needsConfirmation(response)) this.saveToken(response); })
    );
  }

  /** Link aus der Bestätigungs-Mail einlösen – meldet bei Erfolg direkt an (#243). */
  confirmEmail(token: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/confirm-email`, { token }).pipe(
      tap(response => this.saveToken(response))
    );
  }

  /** Bestätigungs-Mail erneut anfordern (#243). Antwortet immer gleich. */
  resendConfirmation(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/resend-confirmation`, { email });
  }

  /** „Passwort vergessen“ (#436): Link an die registrierte Adresse anfordern. Antwortet immer gleich. */
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/forgot-password`, { email });
  }

  /** Neues Passwort mit dem Token aus der Mail setzen – meldet bei Erfolg direkt an (#436). */
  resetPassword(token: string, newPassword: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/reset-password`, { token, newPassword }).pipe(
      tap(response => this.saveToken(response))
    );
  }

  /**
   * Gleicht die Anmeldung mit dem Server ab (#442) – beim Start der App und wenn der Tab wieder
   * in den Vordergrund kommt. Hat sich die Rolle geändert (z. B. Admin-Recht vergeben oder entzogen),
   * wird das neue Token gespeichert, damit Menü und Seiten sie sofort kennen. Ist die Anmeldung
   * ungültig (Konto gelöscht, Passwort zurückgesetzt), wird abgemeldet. Offline passiert nichts.
   */
  refreshSession(): void {
    if (!this.isAuthenticated()) return;
    const context = new HttpContext().set(SKIP_ERROR_TOAST, true);
    this.http.post<AuthResponse>(`${this.apiUrl}/refresh`, null, { context }).subscribe({
      next: response => {
        if (response?.role?.toLowerCase() !== this.getRole()) this.saveToken(response);
      },
      error: (err: { status?: number }) => {
        if (err.status === 401) this.logout();
      }
    });
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    // Gespeicherte Offline-Daten mitlöschen (#358) – wichtig auf geteilten Geräten
    clearOfflineData();
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    const payload = this.decodeToken(token);
    if (!payload?.exp) {
      return false;
    }

    return Date.now() < payload.exp * 1000;
  }

  hasRole(role: string): boolean {
    return this.getRole() === role.toLowerCase();
  }

  getRole(): string | null {
    if (!this.isAuthenticated()) {
      return null;
    }

    const token = this.getToken();
    if (!token) {
      return null;
    }

    const payload = this.decodeToken(token);
    const role = payload?.role
      ?? payload?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

    return role?.toLowerCase() ?? null;
  }

  getUsername(): string | null {
    if (!this.isAuthenticated()) {
      return null;
    }

    const token = this.getToken();
    if (!token) {
      return null;
    }

    const payload = this.decodeToken(token);
    return payload?.username ?? payload?.email ?? null;
  }

  getUserId(): number | null {
    if (!this.isAuthenticated()) {
      return null;
    }

    const token = this.getToken();
    if (!token) {
      return null;
    }

    const payload = this.decodeToken(token);
    const rawId = payload?.sub
      ?? payload?.nameid
      ?? payload?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
    const id = Number(rawId);

    return Number.isFinite(id) ? id : null;
  }

  private saveToken(response: AuthResponse): void {
    if (response?.token) {
      localStorage.setItem(this.tokenKey, response.token);
    }
  }

  private decodeToken(token: string): JwtPayload | null {
    try {
      const payload = token.split('.')[1];
      if (!payload) {
        return null;
      }

      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');

      // atob liefert pro Byte ein Zeichen und kennt kein UTF-8. Umlaute bestehen in UTF-8
      // aber aus zwei Bytes, deshalb würde aus "Jörg" sonst "JÃ¶rg". Wir wandeln die Bytes
      // daher erst in ein Byte-Array um und lassen TextDecoder sie als UTF-8 lesen.
      const binary = atob(normalized);
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      const decoded = new TextDecoder('utf-8').decode(bytes);

      return JSON.parse(decoded) as JwtPayload;
    } catch {
      return null;
    }
  }
}
