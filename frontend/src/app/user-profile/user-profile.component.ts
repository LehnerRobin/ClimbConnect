import { SkeletonComponent } from '../shared/skeleton.component';
import { CarabinerSpinnerComponent } from '../shared/carabiner-spinner.component';
import { Component, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AreaVisit, UserService, GradePyramidRow, ProjectRoute, StyleSplit } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { Appointment, AreasService, ClimbingSession, ProgressEntry } from '../../services/areas.service';
import { Chart, registerables } from 'chart.js';
import { PageBandComponent } from '../shared/page-band.component';
import { GradePyramidComponent } from '../shared/grade-pyramid.component';
import { DudesComponent } from '../shared/dudes.component';
import { ascentStatusClass, gradeClass as gradeColorClass } from '../shared/design-utils';
import { Grade, GradeService } from '../../services/grade.service';
import { ClimbingDay, DayMode, dayChart, rankLabel, routeForPoint } from './climbing-days';

Chart.register(...registerables);

interface MyAppointment extends Appointment {
  areaId: number;
  areaName: string;
  areaLocation?: string | null;
}

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink, PageBandComponent, DudesComponent, GradePyramidComponent, SkeletonComponent, CarabinerSpinnerComponent],
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.css']
})
export class UserProfileComponent implements OnInit, AfterViewInit {

  @ViewChild('gradeChart') gradeChartRef!: ElementRef<HTMLCanvasElement>;

  user = {
    id: 0,
    username: '',
    email: '',
    bio: '',
    preferredGradeScale: 'french',
    memberSince: ''
  };

  stats = {
    totalAscents: 0,
    openProjects: 0,
    favoriteArea: '-'
  };

  areaVisits: AreaVisit[] = [];
  /** Größte Besuchszahl – der Balken dieses Gebiets ist 100 % breit. */
  maxAreaVisits = 1;

  /** Grad-Entwicklung pro Klettertag (#253). */
  climbingDays: ClimbingDay[] = [];
  /** Grad-Pyramide, Begehungsarten und offene Projekte (#356). */
  gradePyramid: GradePyramidRow[] = [];
  styleSplit: StyleSplit | null = null;
  projectRoutes: ProjectRoute[] = [];
  /** Umschalter über dem Diagramm: Durchschnitt (Standard) oder Peak. */
  dayMode: DayMode = 'average';
  /** Grad-Tabelle für die Beschriftung der Y-Achse in der Skala des Users. */
  private grades: Grade[] = [];
  chartReady = false;
  private chart: Chart | null = null;

  myProgress: ProgressEntry[] = [];
  progressError = '';
  profileError = '';
  statsError = '';
  deletingProgressId: number | null = null;
  myAppointments: MyAppointment[] = [];
  /** Vergangene Sessions (#242), neueste zuerst. */
  pastSessions: ClimbingSession[] = [];
  sessionsError = '';
  loadingAppointments = false;
  /** Logbuch lädt noch Profil, Statistik oder Begehungen → Lade-Platzhalter zeigen (#507). */
  logbookLoading = true;
  private statsLoaded = false;
  private progressLoaded = false;
  appointmentError = '';
  deletingAppointmentId: number | null = null;

  saveSuccess = false;
  saveError = '';

  passwordForm = { current: '', newPw: '', confirm: '' };
  passwordSuccess = false;
  passwordError = '';

  /** Konto löschen (#232): erst aufklappen, dann Passwort + Haken als doppelte Bestätigung. */
  deleteOpen = false;
  deleteForm = { password: '', confirmed: false };
  deleteError = '';
  deleting = false;

  constructor(
    private userService: UserService,
    private areasService: AreasService,
    private authService: AuthService,
    private router: Router,
    private gradeService: GradeService,
    private route: ActivatedRoute
  ) {}

  /**
   * Welche Ansicht (#378): „logbook“ = Zahlen, Diagramme, Pyramide, Projekte, Begehungen;
   * „profile“ = Sessions und Einstellungen. Kommt aus den Routendaten (/logbook bzw. /profile).
   */
  get view(): 'logbook' | 'profile' {
    return this.route.snapshot.data['view'] === 'logbook' ? 'logbook' : 'profile';
  }

  ngOnInit(): void {
    this.userService.getMe().subscribe({
      next: (data) => {
        this.user.id                  = data.id;
        this.user.username            = data.username;
        this.user.email               = data.email;
        this.user.bio                 = data.bio ?? '';
        this.user.preferredGradeScale = data.preferredGradeScale ?? 'french';
        this.user.memberSince         = data.memberSince;

        this.gradeService.getGrades().subscribe({
          next: (g) => { this.grades = g; this.buildChart(); },
          error: () => { /* ohne Tabelle bleiben nur die Achsenbeschriftungen leer */ }
        });
        // Nur laden, was die Ansicht zeigt
        if (this.view === 'logbook') {
          this.loadStats();
          this.loadMyProgress();
        } else {
          this.loadMyAppointments();
          this.loadPastSessions();
        }
      },
      error: () => {
        this.profileError = 'Profil konnte nicht geladen werden. Bitte lade die Seite neu.';
        this.logbookLoading = false;
      }
    });
  }

  ngAfterViewInit(): void {
    this.chartReady = true;
    this.buildChart();
  }

  private loadStats(): void {
    this.userService.getStats(this.user.id, this.user.preferredGradeScale ?? 'french').subscribe({
      next: (s) => {
        this.stats.totalAscents = s.totalClimbed ?? 0;
        this.stats.openProjects = s.openProjects ?? 0;
        this.stats.favoriteArea = s.favoriteArea ?? '-';
        this.climbingDays       = s.climbingDays ?? [];
        this.gradePyramid       = s.gradePyramid ?? [];
        this.styleSplit         = s.styleSplit ?? null;
        this.projectRoutes      = s.projectRoutes ?? [];
        this.areaVisits         = s.areaVisits ?? [];
        this.maxAreaVisits      = Math.max(1, ...this.areaVisits.map(v => v.visits));

        // Das <canvas> existiert erst, nachdem @if(climbingDays.length > 0)
        // neu gerendert wurde. Wir warten daher einen Tick, bis Angular die
        // Änderung verarbeitet und @ViewChild('gradeChart') aufgelöst hat,
        // bevor wir versuchen den Chart darauf zu zeichnen.
        setTimeout(() => this.buildChart());
        this.markLogbookPart('stats');
      },
      error: () => {
        this.statsError = 'Statistik konnte nicht geladen werden.';
        this.markLogbookPart('stats');
      }
    });
  }

  /** Ein Teil des Logbuchs ist fertig (auch bei Fehler); sind beide da, Platzhalter weg (#507). */
  private markLogbookPart(part: 'stats' | 'progress'): void {
    if (part === 'stats') this.statsLoaded = true; else this.progressLoaded = true;
    this.logbookLoading = !(this.statsLoaded && this.progressLoaded);
    // Das Diagramm-<canvas> entsteht erst, wenn die Platzhalter weg sind – dann zeichnen
    if (!this.logbookLoading) setTimeout(() => this.buildChart());
  }

  private loadMyProgress(): void {
    this.progressError = '';

    this.areasService.getMyProgress().subscribe({
      next: (progress) => { this.myProgress = progress; this.markLogbookPart('progress'); },
      error: () => {
        this.progressError = 'Begehungen konnten nicht geladen werden.';
        this.markLogbookPart('progress');
      }
    });
  }

  /** Vergangene Termine zeigen kein "Send Dudes!" mehr (#254). */
  isPastAppointment(appointment: MyAppointment): boolean {
    return !appointment.isRunning && !!appointment.date && new Date(appointment.date).getTime() < Date.now();
  }

  /** Lädt eigene Termine (erstellt + beigetreten) mit einer einzigen Anfrage. */
  /** Vergangene Sessions laden (#242) – Grad in der Skala des Users. */
  private loadPastSessions(): void {
    this.areasService.getMySessions(this.user.preferredGradeScale || 'french').subscribe({
      next: (s) => { this.pastSessions = s; },
      error: () => { this.sessionsError = 'Vergangene Sessions konnten nicht geladen werden.'; }
    });
  }

  private loadMyAppointments(): void {
    this.loadingAppointments = true;
    this.appointmentError = '';

    this.areasService.getMyAppointments(true).subscribe({
      next: (appointments) => {
        this.myAppointments = appointments.map((appointment): MyAppointment => ({
          ...appointment,
          areaId: appointment.areaId ?? 0,
          areaName: appointment.areaName ?? '',
          areaLocation: appointment.areaLocation ?? null
        }));
        this.loadingAppointments = false;
      },
      error: () => {
        this.appointmentError = 'Eigene Sessions konnten nicht geladen werden.';
        this.loadingAppointments = false;
      }
    });
  }

  deleteOwnAppointment(appointment: MyAppointment): void {
    const confirmed = window.confirm(`Session \"${appointment.title}\" wirklich löschen?`);
    if (!confirmed) {
      return;
    }

    this.appointmentError = '';
    this.deletingAppointmentId = appointment.id;

    this.areasService.deleteAppointment(appointment.id).subscribe({
      next: () => {
        this.myAppointments = this.myAppointments.filter(item => item.id !== appointment.id);
        this.deletingAppointmentId = null;
      },
      error: (error) => {
        console.error('Appointment delete error:', error);
        this.appointmentError = error.status === 401 || error.status === 403
          ? 'Du darfst nur eigene Sessions löschen.'
          : 'Session konnte nicht gelöscht werden.';
        this.deletingAppointmentId = null;
      }
    });
  }

  deleteProgress(progress: ProgressEntry): void {
    const routeName = progress.route?.name ?? 'diese Begehung';
    const confirmed = window.confirm(`Begehung von "${routeName}" wirklich löschen?`);
    if (!confirmed) {
      return;
    }

    this.progressError = '';
    this.deletingProgressId = progress.id;

    this.areasService.deleteProgress(progress.id).subscribe({
      next: () => {
        this.myProgress = this.myProgress.filter(item => item.id !== progress.id);
        this.deletingProgressId = null;
        this.loadStats();
      },
      error: (error) => {
        console.error('Progress delete error:', error);
        this.progressError = error.status === 401 || error.status === 403
          ? 'Du darfst nur eigene Begehungen löschen.'
          : 'Begehung konnte nicht gelöscht werden.';
        this.deletingProgressId = null;
      }
    });
  }

  /**
   * Liefert eine CSS-Klasse passend zum Begehungs-Status, damit gesendete
   * Routen (Rotpunkt/Flash/Onsight) optisch von offenen Projekten und
   * reinen Toprope-Begehungen unterschieden werden können.
   */
  statusClass(status: string): string {
    return ascentStatusClass(status);
  }

  /** Klassen für den farbigen Grad-Kreis einer Route (neues Design). */
  gradeClass(grade: string | null | undefined): string {
    return 'cc-grade ' + gradeColorClass(grade);
  }

  /** Umschalten zwischen Durchschnitt und Peak (#253). */
  setDayMode(mode: DayMode): void {
    if (this.dayMode === mode) return;
    this.dayMode = mode;
    this.buildChart();
  }

  private buildChart(): void {
    if (!this.chartReady || this.climbingDays.length === 0) return;
    if (!this.gradeChartRef?.nativeElement) return;

    if (this.chart) {
      this.chart.destroy();
    }

    // Höhe eines Punkts = Rang in der Grad-Tabelle (höher = schwerer); im Durchschnitt-Modus
    // eine Kommazahl. Die Y-Achse ist an den ganzen Rängen mit dem Grad in der Skala des Users beschriftet.
    const data = dayChart(this.climbingDays, this.dayMode);
    const scale = this.user.preferredGradeScale || 'french';
    const peak = this.dayMode === 'peak';

    this.chart = new Chart(this.gradeChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [{
          label: peak ? 'Höchster Grad' : 'Durchschnittsgrad',
          data: data.values,
          borderColor: '#A8431B',
          backgroundColor: 'rgba(168, 67, 27, 0.08)',
          pointBackgroundColor: '#FFFDF8',
          pointBorderColor: '#A8431B',
          pointBorderWidth: 3,
          pointHoverRadius: 7,
          tension: 0.3,
          fill: true,
          pointRadius: 5
        }]
      },
      options: {
        // Im Peak-Modus öffnet ein Klick auf einen Punkt die Route mit dem höchsten Grad des Tages
        onClick: (_event, elements) => {
          const id = elements.length ? routeForPoint(this.climbingDays, this.dayMode, elements[0].index) : null;
          if (id !== null) this.router.navigate(['/routes', id]);
        },
        onHover: (event, elements) => {
          const target = event.native?.target as HTMLElement | undefined;
          if (target) target.style.cursor = peak && elements.length ? 'pointer' : 'default';
        },
        plugins: {
          tooltip: {
            backgroundColor: '#1C1A16',
            titleFont: { family: "'Manrope', sans-serif", weight: 700 },
            bodyFont: { family: "'Manrope', sans-serif", size: 14 },
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => data.tooltips[ctx.dataIndex] ?? ''
            }
          },
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { color: 'rgba(23, 21, 15, 0.06)' },
            ticks: { color: '#6A6357', font: { family: "'Manrope', sans-serif", size: 12, weight: 700 } }
          },
          y: {
            min: data.min,
            max: data.max,
            ticks: {
              stepSize: 1,
              color: '#6A6357',
              font: { family: "'Manrope', sans-serif", size: 15, weight: 700 },
              callback: (value) => rankLabel(Number(value), this.grades, scale)
            },
            grid: { color: 'rgba(23, 21, 15, 0.06)' }
          }
        }
      }
    });
  }

  /** Läuft gerade „Profil speichern“? Dann Karabiner im Knopf und Knopf gesperrt (#551). */
  savingProfile = false;
  /** Läuft gerade „Passwort ändern“? (#551) */
  changingPassword = false;

  changePassword(): void {
    if (this.changingPassword) return;
    this.passwordSuccess = false;
    this.passwordError   = '';

    if (this.passwordForm.newPw !== this.passwordForm.confirm) {
      this.passwordError = 'Die neuen Passwörter stimmen nicht überein.';
      return;
    }
    if (this.passwordForm.newPw.length < 8) {
      this.passwordError = 'Das neue Passwort muss mindestens 8 Zeichen lang sein.';
      return;
    }

    this.changingPassword = true;
    this.userService.changePassword(this.passwordForm.current, this.passwordForm.newPw).subscribe({
      next: () => {
        this.changingPassword = false;
        this.passwordSuccess = true;
        this.passwordForm = { current: '', newPw: '', confirm: '' };
      },
      error: (err) => {
        this.changingPassword = false;
        this.passwordError = err?.error?.error ?? 'Passwort konnte nicht geändert werden.';
      }
    });
  }

  /** Bricht das Löschen ab und leert das Formular (das Passwort soll nicht stehen bleiben). */
  cancelDelete(): void {
    this.deleteOpen  = false;
    this.deleteForm  = { password: '', confirmed: false };
    this.deleteError = '';
  }

  /**
   * Löscht das Konto endgültig. Danach ausloggen und zur Startseite – der Token gehört zu
   * einem Konto, das es nicht mehr gibt.
   */
  deleteAccount(): void {
    if (!this.deleteForm.password || !this.deleteForm.confirmed || this.deleting) return;
    this.deleting    = true;
    this.deleteError = '';

    this.userService.deleteAccount(this.deleteForm.password).subscribe({
      next: () => {
        this.authService.logout();
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.deleting    = false;
        this.deleteError = err?.error?.error ?? 'Das Konto konnte nicht gelöscht werden.';
      }
    });
  }

  saveProfile(): void {
    if (this.savingProfile) return;
    this.saveSuccess = false;
    this.saveError   = '';
    this.savingProfile = true;

    this.userService.updateProfile({
      bio: this.user.bio || null,
      preferredGradeScale: this.user.preferredGradeScale || null
    }).subscribe({
      next: (data) => {
        this.savingProfile = false;
        this.user.bio               = data.bio ?? '';
        this.user.preferredGradeScale = data.preferredGradeScale ?? 'french';
        this.saveSuccess = true;
      },
      error: (err) => {
        this.savingProfile = false;
        this.saveError = err?.error?.error ?? 'Profil konnte nicht gespeichert werden.';
      }
    });
  }
}
