import { Component, Input, OnChanges, OnInit, SimpleChanges, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { pageTitle } from '../../title.strategy';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, of, switchMap } from 'rxjs';
import { AppointmentDetail, Area, AreasService } from '../../../services/areas.service';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';
import { PinnwandComponent } from '../pinnwand/pinnwand.component';
import { PageBandComponent } from '../../shared/page-band.component';
import { CarabinerSpinnerComponent } from '../../shared/carabiner-spinner.component';
import { DudesComponent, dudesLabel, isFullyBooked } from '../../shared/dudes.component';
import { AREA_PLACEHOLDER_PHOTO, areaImage, gradeClass } from '../../shared/design-utils';
import { buildIcs, downloadIcs } from '../../shared/calendar-ics';
import { shareLink } from '../../shared/share-link';

/**
 * Eigene Seite für einen Termin (/appointments/:id).
 * Zeigt alle Infos, erlaubt Beitreten/Austreten und – für Ersteller und Admin – Bearbeiten/Löschen.
 */
@Component({
  selector: 'app-appointment-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, PinnwandComponent, PageBandComponent, DudesComponent, CarabinerSpinnerComponent],
  templateUrl: './appointment-detail.component.html',
  styleUrl: './appointment-detail.component.css'
})
export class AppointmentDetailComponent implements OnInit, OnChanges {

  private areasService = inject(AreasService);
  private authService  = inject(AuthService);
  private userService  = inject(UserService);
  private router       = inject(Router);
  /** Tab-Titel mit dem Sessiontitel (#506). */
  private titleService = inject(Title);

  /** Kommt über withComponentInputBinding direkt aus der URL. */
  @Input() id!: string;

  appointment: AppointmentDetail | null = null;
  area: Area | null = null;
  creatorName: string | null = null;
  gradeScale = 'french';

  loading = true;
  notFound = false;
  loadError = '';

  actionRunning = false;
  actionError = '';

  readonly currentUserId = this.authService.getUserId();
  readonly gradeClass = gradeClass;

  ngOnInit(): void {
    this.load();
  }

  /**
   * Die ID kommt per Input-Binding aus der Adresse. Wechselt man direkt zu einer anderen
   * Session, ändert sich nur der Input – ngOnInit läuft nicht nochmal, also hier neu laden (#566).
   */
  ngOnChanges(changes: SimpleChanges): void {
    const id = changes['id'];
    if (id && !id.firstChange && id.currentValue !== id.previousValue) {
      this.appointment = null;
      this.area = null;
      this.creatorName = null;
      this.load();
    }
  }

  load(): void {
    const appointmentId = Number(this.id);
    if (!appointmentId) {
      this.notFound = true;
      this.loading = false;
      return;
    }

    this.loading = true;
    this.notFound = false;
    this.loadError = '';

    // Erst die bevorzugte Skala, damit der Ø-Grad gleich richtig umgerechnet kommt
    this.userService.getPreferredScale().pipe(
      switchMap(scale => {
        this.gradeScale = scale;
        return this.areasService.getAppointmentById(appointmentId, scale);
      })
    ).subscribe({
      next: (detail: AppointmentDetail) => {
        this.appointment = detail;
        this.loading = false;
        this.titleService.setTitle(pageTitle(detail.title || 'Session'));
        this.loadArea(detail.areaId);
        this.loadCreatorName(detail);
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        if (err.status === 404) {
          this.notFound = true;
        } else {
          this.loadError = 'Session konnte nicht geladen werden.';
        }
      }
    });
  }

  // ── Berechnete Werte ──────────────────────────────────────────────────────

  get isLoggedIn(): boolean {
    return this.currentUserId !== null;
  }

  get isSubscribed(): boolean {
    return !!this.appointment?.participants.some(p => p.userId === this.currentUserId);
  }

  get isCreator(): boolean {
    return this.currentUserId !== null && this.appointment?.createdByUserId === this.currentUserId;
  }

  /** Pinnwand sehen nur Teilnehmer, Ersteller und Admin (#245). */
  get canSeePinnwand(): boolean {
    return this.isSubscribed || this.isCreator || this.authService.hasRole('admin');
  }

  /** Ersteller und Admin dürfen bearbeiten und löschen. */
  get canManage(): boolean {
    return this.isCreator || this.authService.hasRole('admin');
  }

  get isFull(): boolean {
    return isFullyBooked(this.appointment?.participantCount, this.appointment?.maxParticipants);
  }

  /** Läuft gerade – vom Start bis Tagesende (#242). */
  get isRunning(): boolean {
    return !!this.appointment?.isRunning;
  }

  /** Vorbei = gestartet und läuft nicht mehr (laufende Termine gelten nicht als vergangen). */
  get isPast(): boolean {
    return !this.isRunning && !!this.appointment?.date && new Date(this.appointment.date).getTime() < Date.now();
  }

  /** Der eingeloggte User hat bei diesem laufenden Termin schon ausgecheckt (#242). */
  get isCheckedOut(): boolean {
    return !!this.appointment?.participants.some(p => p.userId === this.currentUserId && p.checkedOut);
  }

  /** Auschecken-Knopf: nur für Teilnehmer, solange der Termin läuft und man noch da ist. */
  get canCheckout(): boolean {
    return this.isRunning && (this.isSubscribed || this.isCreator) && !this.isCheckedOut;
  }

  /** z. B. "3/5" – ohne Maximum "3/∞" (gleiche Schreibweise wie überall, #228). */
  get participantLabel(): string {
    return dudesLabel(this.appointment?.participantCount, this.appointment?.maxParticipants);
  }

  /** Füllstand für den Balken (0–100). */
  get fillPercent(): number {
    const max = this.appointment?.maxParticipants;
    if (!max) return 0;
    return Math.min(100, Math.round(((this.appointment?.participantCount ?? 0) / max) * 100));
  }

  get scaleLabel(): string {
    switch (this.gradeScale) {
      case 'uiaa':     return 'UIAA';
      case 'american': return 'YDS';
      default:         return 'Französisch';
    }
  }

  /** Bild des Gebiets für den Kopfbereich, sonst ein festes Ersatzfoto. */
  /**
   * Termin als .ics-Datei herunterladen (#353) – öffnet sich in Google-, Apple- oder
   * Outlook-Kalender. Ort = Gebiet (+ Treffpunkt), dazu Beschreibung und Link zur Session.
   */
  addToCalendar(): void {
    const a = this.appointment;
    if (!a?.date) return;
    const place = [this.area?.name, this.area?.location].filter(Boolean).join(', ');
    const location = a.meetingPoint ? `${a.meetingPoint} (${place || 'Klettergebiet'})` : place;
    const ics = buildIcs({
      uid: `appointment-${a.id}@climbconnect`,
      title: `Klettern: ${a.title}`,
      start: a.date,
      location: location || null,
      description: a.description,
      url: `${window.location.origin}/appointments/${a.id}`
    });
    downloadIcs(`climbconnect-session-${a.id}.ics`, ics);
  }

  /** Rückmeldung nach dem Teilen, z. B. "Link kopiert!" (#354). */
  shareMessage = '';
  private shareTimer: ReturnType<typeof setTimeout> | null = null;

  /** Link zur Session teilen (#354): am Handy System-Menü, am PC in die Zwischenablage. */
  async share(): Promise<void> {
    const a = this.appointment;
    if (!a) return;
    const when = a.date
      ? new Date(a.date).toLocaleString('de-AT', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Vienna' })
      : null;
    const result = await shareLink({
      title: a.title,
      text: [`Kletter-Session: ${a.title}`, this.area?.name, when].filter(Boolean).join(' · '),
      url: `${window.location.origin}/appointments/${a.id}`
    });
    const messages: Record<string, string> = {
      copied: 'Link kopiert – jetzt einfügen und verschicken.',
      failed: 'Kopieren ging nicht – bitte den Link aus der Adresszeile kopieren.'
    };
    this.shareMessage = messages[result] ?? '';
    if (this.shareTimer) clearTimeout(this.shareTimer);
    if (this.shareMessage) this.shareTimer = setTimeout(() => this.shareMessage = '', 4000);
  }

  get bandImage(): string {
    return this.area ? areaImage(this.area) : AREA_PLACEHOLDER_PHOTO;
  }

  // ── Aktionen ──────────────────────────────────────────────────────────────

  join(): void {
    if (!this.appointment || this.actionRunning) return;
    this.actionRunning = true;
    this.actionError = '';

    this.areasService.subscribeToAppointment(this.appointment.id).subscribe({
      next: () => this.reloadAfterAction(),
      error: (err: HttpErrorResponse) => {
        this.actionRunning = false;
        this.actionError = err.error?.error ?? 'Beitreten ist fehlgeschlagen.';
      }
    });
  }

  /** Auschecken (#242): man zählt danach nicht mehr als "jetzt dort". */
  checkout(): void {
    if (!this.appointment || this.actionRunning) return;
    this.actionRunning = true;
    this.actionError = '';

    this.areasService.checkoutFromAppointment(this.appointment.id).subscribe({
      next: () => this.reloadAfterAction(),
      error: (err: HttpErrorResponse) => {
        this.actionRunning = false;
        this.actionError = err.error?.error ?? 'Auschecken ist fehlgeschlagen.';
      }
    });
  }

  leave(): void {
    if (!this.appointment || this.actionRunning) return;
    this.actionRunning = true;
    this.actionError = '';

    this.areasService.unsubscribeFromAppointment(this.appointment.id).subscribe({
      next: () => this.reloadAfterAction(),
      error: () => {
        this.actionRunning = false;
        this.actionError = 'Austreten ist fehlgeschlagen.';
      }
    });
  }

  deleteAppointment(): void {
    if (!this.appointment || this.actionRunning) return;
    if (!window.confirm(`Session "${this.appointment.title}" wirklich löschen?`)) return;

    const areaId = this.appointment.areaId;
    this.actionRunning = true;
    this.actionError = '';

    this.areasService.deleteAppointment(this.appointment.id).subscribe({
      next: () => this.router.navigate(['/areas', areaId]),
      error: (err: HttpErrorResponse) => {
        this.actionRunning = false;
        this.actionError = err.status === 401 || err.status === 403
          ? 'Du darfst diese Session nicht löschen.'
          : 'Session konnte nicht gelöscht werden.';
      }
    });
  }

  // ── Laden ─────────────────────────────────────────────────────────────────

  /** Nach Beitreten/Austreten Teilnehmerliste und Ø-Grad neu holen. */
  private reloadAfterAction(): void {
    if (!this.appointment) return;
    this.areasService.getAppointmentById(this.appointment.id, this.gradeScale).subscribe({
      next: (detail: AppointmentDetail) => {
        this.appointment = detail;
        this.actionRunning = false;
      },
      error: () => {
        this.actionRunning = false;
      }
    });
  }

  private loadArea(areaId: number): void {
    this.areasService.getAreaById(areaId).pipe(
      catchError(() => of(null))
    ).subscribe(area => this.area = area);
  }

  /** Name des Erstellers: aus der Teilnehmerliste, sonst über das öffentliche Profil. */
  private loadCreatorName(detail: AppointmentDetail): void {
    const fromParticipants = detail.participants.find(p => p.userId === detail.createdByUserId);
    if (fromParticipants) {
      this.creatorName = fromParticipants.username;
      return;
    }
    this.userService.getPublicProfile(detail.createdByUserId).pipe(
      catchError(() => of(null))
    ).subscribe(profile => this.creatorName = profile?.username ?? null);
  }
}
