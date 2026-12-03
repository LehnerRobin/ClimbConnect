import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';

/**
 * Zähler der wartenden Safety-Reports für Admins (#320).
 * Ein gemeinsamer Wert für Menü und Admin-Reiter: wer Reports prüft, ruft danach
 * refresh() auf und beide Anzeigen sind sofort aktuell.
 */
@Injectable({ providedIn: 'root' })
export class PendingReportsService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/api/reports/pending-count`;

  /** Anzahl wartender Reports; 0 auch dann, wenn die Abfrage fehlschlägt. */
  readonly count = signal(0);

  /** Lädt die Anzahl neu. Fehler werden still ignoriert – der Zähler ist nur ein Hinweis. */
  refresh(): void {
    this.http.get<{ count: number }>(this.url).subscribe({
      next: res => this.count.set(res.count),
      error: () => this.count.set(0)
    });
  }
}
