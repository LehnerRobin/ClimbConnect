import { CarabinerSpinnerComponent } from '../../shared/carabiner-spinner.component';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  AppointmentCreateRequest,
  AppointmentUpdateRequest,
  Area,
  AreasService
} from '../../../services/areas.service';
import { PageBandComponent } from '../../shared/page-band.component';
import { AreaPickerComponent } from '../../shared/area-picker.component';

/** Kleinstes erlaubtes Minimum (wie im Backend): allein klettern braucht keinen Termin. */
const MIN_DUDES = 2;

@Component({
  selector: 'app-appointment-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageBandComponent, AreaPickerComponent, CarabinerSpinnerComponent],
  templateUrl: './appointment-form.component.html',
  styleUrl: './appointment-form.component.css'
})
export class AppointmentFormComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private areasService = inject(AreasService);

  areaId = Number(this.route.snapshot.paramMap.get('id'));
  appointmentId = Number(this.route.snapshot.paramMap.get('appointmentId')) || null;

  /**
   * Von der Sessions-Seite aus (/appointments/new) steht noch kein Gebiet fest –
   * dann zeigt das Formular ein Gebietsfeld mit Tipp-Suche (#504).
   */
  readonly pickArea = !this.areaId && !this.appointmentId;
  /** Alle Gebiete für das Gebietsfeld (nur wenn pickArea). */
  areas: Area[] = [];

  loading = false;
  submitting = false;
  errorMessage = '';

  /** Ursprünglicher Zeitpunkt beim Bearbeiten – ein unveränderter vergangener Termin darf gespeichert werden. */
  private loadedStart: number | null = null;

  form = {
    title: '',
    date: toLocalDateInput(new Date()),
    time: '18:00',
    meetingPoint: '',
    description: '',
    // Standard (#228): mindestens 2 Dudes, Maximum leer = "Open End"
    minParticipants: MIN_DUDES as number | null,
    maxParticipants: null as number | null
  };

  get isEditMode(): boolean {
    return this.appointmentId !== null;
  }

  ngOnInit(): void {
    if (this.isEditMode && this.appointmentId) {
      this.loadAppointment(this.appointmentId);
      return;
    }

    // Gewählter Kalendertag von der Sessions-Seite (?datum=yyyy-MM-dd), nur heute oder später (#504)
    const day = this.route.snapshot.queryParamMap.get('datum');
    if (isValidFutureDay(day)) {
      this.form.date = day;
    }

    if (this.pickArea) {
      this.areasService.getAreas().subscribe({
        next: areas => this.areas = areas,
        error: () => this.errorMessage = 'Gebiete konnten nicht geladen werden.'
      });
    }
  }

  /** Gebiet aus dem Gebietsfeld übernehmen (#504). */
  onAreaPicked(area: Area): void {
    this.areaId = area.id;
    if (this.errorMessage === 'Bitte wähle ein Gebiet.') this.errorMessage = '';
  }

  loadAppointment(appointmentId: number): void {
    this.loading = true;
    this.errorMessage = '';

    this.areasService.getAppointmentById(appointmentId).subscribe({
      next: (appointment) => {
        this.form.title = appointment.title ?? '';
        this.form.meetingPoint = appointment.meetingPoint ?? '';
        this.form.description = appointment.description ?? '';
        this.form.minParticipants = appointment.minParticipants ?? MIN_DUDES;
        this.form.maxParticipants = appointment.maxParticipants ?? null;

        if (appointment.date) {
          // Das Backend liefert UTC ("...Z"); das Formular zeigt Ortszeit
          const date = new Date(appointment.date);
          this.form.date = toLocalDateInput(date);
          this.form.time = toLocalTimeInput(date);
          this.loadedStart = date.getTime();
        }

        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Session konnte nicht geladen werden.';
        this.loading = false;
      }
    });
  }

  saveAppointment(): void {
    // Läuft schon eine Anfrage (z. B. Enter im Formular)? Dann nicht doppelt schicken (#551)
    if (this.submitting) return;
    this.errorMessage = '';

    if (!this.areaId) {
      this.errorMessage = this.pickArea ? 'Bitte wähle ein Gebiet.' : 'Ungültige Gebiets-ID.';
      return;
    }

    if (!this.form.title.trim()) {
      this.errorMessage = 'Bitte gib einen Titel ein.';
      return;
    }

    if (!this.form.date || !this.form.time) {
      this.errorMessage = 'Bitte gib Datum und Uhrzeit ein.';
      return;
    }

    // Datum und Uhrzeit aus dem Formular sind Ortszeit des Browsers
    const start = new Date(`${this.form.date}T${this.form.time}:00`);
    if (isNaN(start.getTime())) {
      this.errorMessage = 'Bitte gib ein gültiges Datum und eine gültige Uhrzeit ein.';
      return;
    }
    if (start.getTime() < Date.now() && (!this.isEditMode || start.getTime() !== this.loadedStart)) {
      this.errorMessage = 'Die Session darf nicht in der Vergangenheit liegen.';
      return;
    }

    const min = this.form.minParticipants || MIN_DUDES;
    const max = this.form.maxParticipants || null;
    if (min < MIN_DUDES) {
      this.errorMessage = `Mindestens ${MIN_DUDES} Dudes – allein klettern braucht keine Session.`;
      return;
    }
    if (max !== null && max < min) {
      this.errorMessage = 'Das Maximum darf nicht kleiner als das Minimum sein. Für kein Limit das Feld leer lassen.';
      return;
    }

    const appointment: AppointmentCreateRequest | AppointmentUpdateRequest = {
      title: this.form.title.trim(),
      // Als UTC senden ("...Z"), damit Backend und alle Browser denselben Zeitpunkt meinen
      date: start.toISOString(),
      meetingPoint: this.form.meetingPoint.trim() || null,
      description: this.form.description.trim() || null,
      minParticipants: min,
      maxParticipants: max
    };

    this.submitting = true;

    const request = this.isEditMode && this.appointmentId
      ? this.areasService.updateAppointment(this.appointmentId, appointment)
      : this.areasService.createAppointment(this.areaId, appointment);

    request.subscribe({
      next: (saved) => {
        this.submitting = false;
        // Nach dem Speichern direkt die Termin-Seite zeigen
        const id = this.appointmentId ?? saved?.id;
        this.router.navigate(id ? ['/appointments', id] : ['/areas', this.areaId]);
      },
      error: (error) => {
        console.error('Appointment save error:', error);
        this.submitting = false;

        if (error.status === 401 || error.status === 403) {
          this.errorMessage = this.isEditMode
            ? 'Du darfst nur eigene Sessions bearbeiten.'
            : 'Du musst eingeloggt sein, um eine Klettersession zu erstellen.';
        } else {
          this.errorMessage = this.isEditMode
            ? 'Session konnte nicht gespeichert werden.'
            : 'Klettersession konnte nicht erstellt werden.';
        }
      }
    });
  }
}

/** Ist `value` ein gültiger Tag im Format yyyy-MM-dd, und zwar heute oder später? (#504) */
export function isValidFutureDay(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  // Ungültige Tage wie 2026-02-31 würde Date still verschieben – darum Rückprüfung
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return false;
  return value >= toLocalDateInput(new Date());
}

/** Datum im Format yyyy-MM-dd in Ortszeit (für <input type="date">). */
function toLocalDateInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Uhrzeit im Format HH:mm in Ortszeit (für <input type="time">). */
function toLocalTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
