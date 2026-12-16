import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../environments/environment';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';

/** Alter Speicherort im Browser – wird nach dem Login einmalig ins Konto übernommen. */
export const LEGACY_STORAGE_KEY = 'cc_favorite_areas';

/**
 * Lieblingsgebiete des angemeldeten Users (#181). Gespeichert im Konto (Backend), damit sie
 * auf jedem Gerät da sind. Ohne Login gibt es keine Favoriten – ein Klick aufs Herz führt
 * zum Login.
 */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  private notify = inject(NotificationService);
  private api = `${environment.apiUrl}/api/favorites/areas`;

  /** Aktuelle Favoriten; ein neues Set bei jeder Änderung, damit computed()/Signale reagieren. */
  readonly ids = signal<ReadonlySet<number>>(new Set());

  /** Für welchen Token zuletzt geladen wurde – erkennt Login, Logout und Benutzerwechsel. */
  private loadedFor: string | null = null;

  /** Zu welchem Login die Werte in `ids` gehören (null = niemand). */
  private owner: string | null = null;

  /** Ist das Gebiet ein Favorit? Lädt beim ersten Aufruf nach einem Login die Liste. */
  isFavorite(areaId: number): boolean {
    this.ensureLoaded();
    // Nur Favoriten des gerade angemeldeten Users zählen – auch bevor die neue Liste da ist
    return this.owner === this.currentToken() && this.ids().has(areaId);
  }

  /** Ids aller Favoriten (z. B. für die Karte). */
  get favoriteIds(): number[] {
    this.ensureLoaded();
    return this.owner === this.currentToken() ? [...this.ids()] : [];
  }

  /**
   * Favorit setzen oder entfernen. Die Anzeige ändert sich sofort; schlägt die Anfrage fehl,
   * wird sie zurückgesetzt. Ohne Login geht es zur Anmeldung.
   */
  toggle(areaId: number): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }
    this.ensureLoaded();
    const wasFavorite = this.owner === this.loadedFor && this.ids().has(areaId);
    this.setLocal(areaId, !wasFavorite);
    const request = wasFavorite
      ? this.http.delete<void>(`${this.api}/${areaId}`)
      : this.http.put<void>(`${this.api}/${areaId}`, null);
    request.subscribe({
      error: () => {
        this.setLocal(areaId, wasFavorite);
        this.notify.showError('Favorit konnte nicht gespeichert werden.');
      }
    });
  }

  /** Favoriten-Ids direkt vom Server (z. B. für die Startseite, #379). Leer bei Fehler. */
  fetchIds(): Observable<number[]> {
    return this.http.get<number[]>(this.api).pipe(catchError(() => of([] as number[])));
  }

  /** Lädt die Favoriten neu, sobald sich der angemeldete User geändert hat. */
  private ensureLoaded(): void {
    const token = this.currentToken();
    if (token === this.loadedFor) return;
    this.loadedFor = token;
    // isFavorite() läuft auch, während Angular das Template zeichnet – dort sind Änderungen an
    // Signalen verboten (NG0600). Die alte Liste wird deshalb erst danach geleert; bis dahin
    // blendet die owner-Prüfung sie aus.
    queueMicrotask(() => {
      if (this.loadedFor === token && this.owner !== token) this.setIds(token, new Set());
    });
    if (!token) return;

    this.http.get<number[]>(this.api).subscribe({
      next: (ids) => {
        if (this.loadedFor !== token) return; // inzwischen ab- oder umgemeldet
        this.setIds(token, new Set(ids));
        this.importLegacy();
      },
      error: () => { /* ohne Liste bleibt das Herz leer – kein Grund für eine Fehlermeldung */ }
    });
  }

  /** Favoriten von früher (nur im Browser gespeichert) einmalig ins Konto übernehmen. */
  private importLegacy(): void {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return;
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    let old: unknown;
    try { old = JSON.parse(raw); } catch { return; }
    if (!Array.isArray(old)) return;
    for (const id of old) {
      if (typeof id !== 'number' || this.ids().has(id)) continue;
      this.setLocal(id, true);
      // Gibt es das Gebiet nicht mehr (404), wird es einfach wieder entfernt
      this.http.put<void>(`${this.api}/${id}`, null).subscribe({ error: () => this.setLocal(id, false) });
    }
  }

  private setLocal(areaId: number, favorite: boolean): void {
    const base = this.owner === this.loadedFor ? this.ids() : new Set<number>();
    const next = new Set(base);
    if (favorite) next.add(areaId); else next.delete(areaId);
    this.setIds(this.loadedFor, next);
  }

  /** Setzt die Favoriten und merkt sich, zu welchem Login sie gehören. */
  private setIds(owner: string | null, ids: ReadonlySet<number>): void {
    this.owner = owner;
    this.ids.set(ids);
  }

  /** Token des angemeldeten Users oder null. */
  private currentToken(): string | null {
    return this.auth.isAuthenticated() ? this.auth.getToken() : null;
  }
}
