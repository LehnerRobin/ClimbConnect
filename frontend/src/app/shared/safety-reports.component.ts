import { Component, Input, OnChanges, SimpleChanges, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AreasService, ReportCreateRequest, SafetyReport } from '../../services/areas.service';
import { AuthService } from '../../services/auth.service';
import { MAX_INPUT_BYTES, uploadErrorMessage } from './image-prepare';
import { ZoomableDirective } from './lightbox';
import { CarabinerSpinnerComponent } from './carabiner-spinner.component';

/** Ein Sektor, den man auf der Gebietsseite als Ziel einer Meldung wählen kann. */
export interface ReportSectorOption {
  id: number;
  name: string;
}

/**
 * Sicherheitsmeldungen (#224) – gemeinsam für Gebiets- und Routenseite.
 *
 * - Zeigt die vom Team freigegebenen Warnungen, schwerste zuerst. Auf der Routenseite auch die
 *   Warnungen zu Sektor und Gebiet, auf der Gebietsseite auch die zu Sektoren und Routen.
 * - Eigene, noch nicht geprüfte Meldungen sieht nur der Verfasser, markiert mit „Wird geprüft".
 * - Formular „Problem melden": auf der Gebietsseite wählbar ganzes Gebiet oder ein Sektor.
 *
 * Entweder areaId (Gebietsseite) oder routeId (Routenseite) setzen.
 */
@Component({
  selector: 'app-safety-reports',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, ZoomableDirective, CarabinerSpinnerComponent],
  templateUrl: './safety-reports.component.html',
  styleUrl: './safety-reports.component.css'
})
export class SafetyReportsComponent implements OnChanges {
  private readonly areasService = inject(AreasService);
  private readonly authService  = inject(AuthService);

  /** Gebietsseite: Id des Gebiets. */
  @Input() areaId?: number;
  /** Routenseite: Id der Route. */
  @Input() routeId?: number;
  /** Gebietsseite: Sektoren, die man als Ziel wählen kann. */
  @Input() sectors: ReportSectorOption[] = [];

  reports: SafetyReport[] = [];
  loadError = '';

  // Formular
  showForm = false;
  /** "area" oder die Id eines Sektors als Text (Wert des Auswahlfelds). */
  target = 'area';
  text = '';
  severity = 'Low';
  photoFile: File | null = null;
  sending = false;
  error = '';
  sent = false;

  /** Neu laden, wenn sich Gebiet oder Route ändern – nicht bei jeder neuen Sektorliste. */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['areaId'] || changes['routeId']) this.load();
  }

  get isLoggedIn(): boolean {
    return this.authService.isAuthenticated();
  }

  /** Freigegebene Warnungen (öffentlich). */
  get warnings(): SafetyReport[] {
    return this.reports.filter(r => r.status === 'Approved');
  }

  /** Eigene Meldungen, die noch auf die Prüfung warten. */
  get pending(): SafetyReport[] {
    return this.reports.filter(r => r.status === 'Pending');
  }

  /** Lädt die Meldungen passend zur Seite neu. */
  load(): void {
    const request = this.routeId
      ? this.areasService.getRouteReports(this.routeId)
      : this.areaId ? this.areasService.getAreaReports(this.areaId) : null;
    if (!request) return;

    this.loadError = '';
    request.subscribe({
      next: reports => { this.reports = reports; },
      error: () => { this.loadError = 'Sicherheitsmeldungen konnten nicht geladen werden.'; }
    });
  }

  /** Deutsche Bezeichnung des Schweregrads. */
  severityLabel(severity: string): string {
    switch (severity) {
      case 'High':   return 'Hoch';
      case 'Medium': return 'Mittel';
      default:       return 'Niedrig';
    }
  }

  /** CSS-Klasse für die Farbe nach Schweregrad. */
  severityClass(severity: string): string {
    switch (severity) {
      case 'High':   return 'severity-high';
      case 'Medium': return 'severity-medium';
      default:       return 'severity-low';
    }
  }

  /**
   * Zeigt, worauf sich eine Warnung bezieht – aber nur, wenn es nicht die aktuelle Seite ist
   * (z. B. „Gebiet" auf der Routenseite oder der Sektorname auf der Gebietsseite).
   */
  targetLabel(report: SafetyReport): string | null {
    const t = report.target;
    if (!t) return null;
    if (this.routeId && t.type === 'route' && t.id === this.routeId) return null;
    if (this.areaId && t.type === 'area' && t.id === this.areaId) return null;
    switch (t.type) {
      case 'area':   return `Ganzes Gebiet ${t.name}`;
      case 'sector': return `Sektor ${t.name}`;
      default:       return `Route ${t.name}`;
    }
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    this.sent = false;
    this.error = '';
  }

  onPhotoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > MAX_INPUT_BYTES) {
      this.error = 'Das Foto darf maximal 30 MB groß sein.';
      return;
    }
    this.error = '';
    this.photoFile = file;
  }

  /** Ziel der Meldung aus der Seite und der Auswahl im Formular. */
  buildTarget(): Pick<ReportCreateRequest, 'areaId' | 'sectorId' | 'routeId'> {
    if (this.routeId) return { routeId: this.routeId };
    if (this.target !== 'area') return { sectorId: Number(this.target) };
    return { areaId: this.areaId };
  }

  submit(): void {
    const text = this.text.trim();
    if (!text || this.sending) return;
    this.sending = true;
    this.error = '';

    const post = (photoUrl: string | null) => {
      this.areasService.createReport({ ...this.buildTarget(), text, severity: this.severity, photoUrl }).subscribe({
        next: () => {
          this.sending  = false;
          this.sent     = true;
          this.showForm = false;
          this.text = '';
          this.severity = 'Low';
          this.target = 'area';
          this.photoFile = null;
          this.load();   // eigene Meldung erscheint als „Wird geprüft"
        },
        error: () => {
          this.sending = false;
          this.error = 'Die Meldung konnte nicht gespeichert werden.';
        }
      });
    };

    if (this.photoFile) {
      this.areasService.uploadImage(this.photoFile).subscribe({
        next: res => post(res.url),
        error: err => {
          this.sending = false;
          this.error = uploadErrorMessage(err, 'Foto-Upload fehlgeschlagen.');
        }
      });
    } else {
      post(null);
    }
  }
}
