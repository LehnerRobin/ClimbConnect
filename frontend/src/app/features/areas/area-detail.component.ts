import { FavoritesService } from '../../../services/favorites.service';
import { AreaWeatherComponent } from '../../shared/area-weather.component';
import { areaInfoRows, developedByText } from '../../shared/area-infos';
import { closureState, closureText } from '../../shared/area-closure';
import { MonthCalendarComponent, DayStats } from '../appointments/month-calendar.component';
import { viennaCurrentMonth, viennaDayKey, viennaTodayKey } from '../../shared/vienna-date';
import { WeatherService, RainRisk, rainRisk } from '../../../services/weather.service';
import { appleMapsDirections, googleMapsDirections, isAppleDevice } from '../../shared/navigation-links';
import { AreaTextPipe } from '../../shared/area-text';
import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { pageTitle } from '../../title.strategy';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Appointment, AppointmentDetail, Area, AreaClassic, AreasService, ClimbingRoute, Sector } from '../../../services/areas.service';
import { FeedbackService } from '../../../services/feedback.service';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';
import { PinnwandComponent } from '../pinnwand/pinnwand.component';
import { PageBandComponent } from '../../shared/page-band.component';
import { DudesComponent } from '../../shared/dudes.component';
import { SafetyReportsComponent } from '../../shared/safety-reports.component';
import { areaImage, gradeClass, showAreaFallbackPhoto } from '../../shared/design-utils';
import { RouteBadgesComponent } from '../../shared/route-badges.component';
import { TopoViewerComponent } from '../../shared/topo-viewer.component';
import { AreaExplorerComponent } from '../../shared/area-explorer.component';
import { TopoImage, TopoService } from '../../../services/topo.service';
import { Grade, GradeService } from '../../../services/grade.service';

interface SectorWithRoutes extends Sector {
  expanded: boolean;
  loadingRoutes: boolean;
  routes: ClimbingRoute[];
  /** Wandfotos mit eingezeichneten Routen (#307); leer, wenn es noch keine gibt. */
  topos: TopoImage[];
  /** Route, über der in der Liste gerade die Maus oder der Fokus ist – wird im Topo hervorgehoben. */
  highlightedRouteId: number | null;
  /** Routen wurden schon geladen (auch wenn es keine gibt) – nicht nochmal laden. */
  routesLoaded?: boolean;
}

import { SectorSunComponent } from './sector-sun.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
/** Die vier Reiter der Gebietsseite (#502); der Wert steht so in der Adresse (?tab=…). */
export type AreaTab = 'uebersicht' | 'routen' | 'sessions' | 'anreise';

/** Reihenfolge und Beschriftung der Reiter (#502). */
export const AREA_TABS: ReadonlyArray<{ id: AreaTab; label: string }> = [
  { id: 'uebersicht', label: 'Übersicht' },
  { id: 'routen', label: 'Routen' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'anreise', label: 'Anreise' }
];

/** Unbekannter oder fehlender Wert in ?tab= → Übersicht (#502). */
export function parseAreaTab(value: string | null | undefined): AreaTab {
  return AREA_TABS.some(t => t.id === value) ? (value as AreaTab) : 'uebersicht';
}

@Component({
  selector: 'app-area-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, PinnwandComponent, PageBandComponent, DudesComponent, SafetyReportsComponent, RouteBadgesComponent, TopoViewerComponent, AreaWeatherComponent, MonthCalendarComponent, AreaExplorerComponent, SectorSunComponent, SkeletonComponent, EmptyStateComponent, AreaTextPipe],
  templateUrl: './area-detail.component.html',
  styleUrl: './area-detail.component.css'
})
export class AreaDetailComponent implements OnInit, OnDestroy {

  /** Ist die Gebietsbeschreibung aufgeklappt? (#503) */
  readonly descriptionExpanded = signal(false);
  /** Ist die Beschreibung gerade gekürzt (Text länger als 3 Zeilen)? Nur dann gibt es den Knopf. */
  readonly descriptionClamped = signal(false);
  /** Misst neu, wenn sich die Breite ändert (z. B. Handy drehen). */
  private descriptionObserver?: ResizeObserver;
  private descriptionEl?: HTMLElement;

  /** Der Absatz erscheint erst nach dem Laden – darum ein Setter statt ngAfterViewInit. */
  @ViewChild('areaDescription') set areaDescription(ref: ElementRef<HTMLElement> | undefined) {
    if (ref?.nativeElement === this.descriptionEl) return;
    this.descriptionObserver?.disconnect();
    this.descriptionEl = ref?.nativeElement;
    if (!this.descriptionEl) return;
    if (typeof ResizeObserver !== 'undefined') {
      // ResizeObserver meldet sich direkt nach observe() einmal – das ist die erste Messung
      this.descriptionObserver = new ResizeObserver(() => this.measureDescription());
      this.descriptionObserver.observe(this.descriptionEl);
    }
  }

  private route = inject(ActivatedRoute);
  private areasService = inject(AreasService);
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private feedbackService = inject(FeedbackService);
  private topoService = inject(TopoService);
  private gradeService = inject(GradeService);
  /** Tab-Titel mit dem Gebietsnamen (#506). */
  private titleService = inject(Title);
  /** Favoriten liegen im Browser (localStorage) – funktioniert auch ohne Login (#248). */
  favoritesService = inject(FavoritesService);

  /** Gemeinsamer Bild-Helfer aus design-utils, damit das Template ihn aufrufen kann. */
  readonly areaImage = areaImage;
  readonly showAreaFallbackPhoto = showAreaFallbackPhoto;

  area?: Area;
  /** Ausgefüllte Gebietsinfos (#349). */
  readonly infoRows = areaInfoRows;
  /** Dank an die Erschließer, klein unten auf der Seite (#318). */
  readonly developedBy = developedByText;
  /** Sperre (#350) – nutzt todayKey vom Kalender unten */
  readonly closureState = closureState;
  readonly closureText = closureText;

  // ── Terminkalender des Gebiets (#352) ──────────────────────────────
  private weatherService = inject(WeatherService);
  calendarYear  = viennaCurrentMonth().year;
  calendarMonth = viennaCurrentMonth().month;
  readonly todayKey = viennaTodayKey();
  /** Gewählter Tag filtert die Terminliste; null = alle Termine. */
  selectedDay: string | null = null;
  /** Regenrisiko der nächsten 7 Tage für die Rahmen im Kalender. */
  weatherByDay: Record<string, RainRisk> = {};
  /** Navigation (#351): auf Apple-Geräten Apple Karten zuerst, sonst Google Maps. */
  readonly appleFirst = isAppleDevice();
  readonly googleMaps = googleMapsDirections;
  readonly appleMaps = appleMapsDirections;
  sectors: SectorWithRoutes[] = [];
  /** Meistbegangene Routen des Gebiets (#325) – leer blendet den Abschnitt aus. */
  classics: AreaClassic[] = [];
  appointments: Appointment[] = [];

  // IDs der Termine, bei denen der User schon angemeldet ist
  subscribedIds = new Set<number>();
  currentUserId: number | null = null;
  deletingAppointmentId: number | null = null;
  appointmentActionError = '';

  expandedAppointmentId: number | null = null;
  appointmentDetails: { [id: number]: AppointmentDetail } = {};

  gradeScale = 'french';
  /** Grad-Tabelle für die Linienfarben im Topo. */
  grades: Grade[] = [];

  loading = true;
  errorMessage = '';

  // Meldungen, wenn ein Teil der Seite nicht geladen werden konnte
  sectorsError = '';
  appointmentsError = '';
  appointmentDetailError: Record<number, string> = {};

  private destroyRef = inject(DestroyRef);
  private router = inject(Router);

  /** Reiter der Seite (#502). */
  readonly tabs = AREA_TABS;
  /** Gewählter Reiter – kommt allein aus der Adresse (?tab=), damit Teilen und Zurück funktionieren. */
  readonly tab = signal<AreaTab>('uebersicht');

  ngOnDestroy(): void {
    this.descriptionObserver?.disconnect();
  }

  /** „mehr lesen“ / „weniger“ (#503). Nach dem Zuklappen neu messen, ob der Knopf noch nötig ist. */
  toggleDescription(): void {
    this.descriptionExpanded.update(open => !open);
    if (!this.descriptionExpanded()) {
      requestAnimationFrame(() => this.measureDescription());
    }
  }

  /**
   * Prüft, ob der Text abgeschnitten ist: Bei gekürztem Absatz ist die volle Höhe (scrollHeight)
   * größer als die sichtbare (clientHeight). Aufgeklappt bleibt der Knopf stehen („weniger“).
   */
  protected measureDescription(): void {
    const el = this.descriptionEl;
    if (!el || this.descriptionExpanded()) return;
    this.descriptionClamped.set(el.scrollHeight > el.clientHeight + 1);
  }

  ngOnInit(): void {
    this.currentUserId = this.authService.getUserId();
    // Auf jede neue ID reagieren, nicht nur auf die erste: Angular verwendet die Seite weiter,
    // wenn man direkt von einem Gebiet zum nächsten wechselt (z. B. Zurück-Taste) (#566)
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => this.openArea(Number(params.get('id'))));

    // Reiter aus ?tab= lesen; der alte Link …#sektoren (Session-Seite) öffnet „Routen“ (#502)
    (this.route.queryParamMap ?? of(this.route.snapshot.queryParamMap))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(query => {
        const wanted = query.get('tab');
        const fromFragment = !wanted && this.route.snapshot.fragment === 'sektoren' ? 'routen' : null;
        this.tab.set(fromFragment ?? parseAreaTab(wanted));
        if (this.tab() === 'uebersicht') this.loadAllSectorRoutes();
      });
  }

  /**
   * Reiter wechseln (#502): über den Router, damit ein Verlaufseintrag entsteht (Zurück-Taste)
   * und der Link teilbar ist. „Übersicht“ ist der Standard und steht nicht in der Adresse.
   */
  selectTab(id: AreaTab): void {
    if (id === this.tab()) return;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: id === 'uebersicht' ? null : id },
      queryParamsHandling: 'merge'
    });
  }

  /** Tastatur in der Reiter-Leiste (WAI-ARIA-Tabs): Pfeil links/rechts, Pos1, Ende (#502). */
  onTabKey(event: KeyboardEvent): void {
    const i = this.tabs.findIndex(t => t.id === this.tab());
    const next = event.key === 'ArrowRight' ? (i + 1) % this.tabs.length
      : event.key === 'ArrowLeft' ? (i - 1 + this.tabs.length) % this.tabs.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? this.tabs.length - 1
      : -1;
    if (next < 0) return;
    event.preventDefault();
    const id = this.tabs[next].id;
    this.selectTab(id);
    // Fokus mitnehmen, sobald der neue Reiter gezeichnet ist
    setTimeout(() => document.getElementById('tab-' + id)?.focus());
  }

  /** Übersicht zeigt die Routenanzahl je Sektor – dafür die (wenigen) Routenlisten nachladen (#502). */
  private loadAllSectorRoutes(): void {
    for (const sector of this.sectors) this.ensureRoutes(sector);
  }

  /** Summe der geladenen Routen eines Sektors; null, solange sie noch laden (#502). */
  routeCountOf(sector: SectorWithRoutes): number | null {
    return sector.routesLoaded ? sector.routes.length : null;
  }

  /** Lädt ein Gebiet und setzt vorher alles zurück, was noch zum vorigen Gebiet gehört (#566). */
  private openArea(id: number): void {
    // Neues Gebiet: Beschreibung wieder eingeklappt, Knopf neu messen (#503, #566)
    this.descriptionExpanded.set(false);
    this.descriptionClamped.set(false);
    this.area = undefined;
    this.sectors = [];
    this.classics = [];
    this.appointments = [];
    this.appointmentDetails = {};
    this.expandedAppointmentId = null;
    this.selectedDay = null;
    this.sectorsError = '';
    this.appointmentsError = '';

    if (!id) {
      this.errorMessage = 'Ungültige Area-ID.';
      this.loading = false;
      return;
    }

    this.userService.getPreferredScale().subscribe(scale => {
      this.gradeScale = scale;
      // Klassiker in der Skala des Users; ohne sie fehlt nur der Abschnitt
      this.areasService.getAreaClassics(id, scale).subscribe({ next: c => this.classics = c, error: () => this.classics = [] });
    });
    // Ohne Tabelle sind die Linien grau – die Seite funktioniert trotzdem
    this.gradeService.getGrades().subscribe({ next: grades => this.grades = grades, error: () => {} });

    this.loadAreaDetails(id);
  }

  loadAreaDetails(areaId: number): void {
    this.loading = true;
    this.errorMessage = '';

    this.areasService.getAreaById(areaId).subscribe({
      next: (area) => {
        this.area = area;
        this.loading = false;
        this.titleService.setTitle(pageTitle(area.name));
      },
      error: () => {
        this.errorMessage = 'Gebiet konnte nicht geladen werden.';
        this.loading = false;
      }
    });

    this.areasService.getSectorsByArea(areaId).subscribe({
      next: (sectors) => {
        this.sectors = sectors.map(sector => ({
          ...sector,
          expanded: false,
          loadingRoutes: false,
          routes: [],
          topos: [],
          highlightedRouteId: null,
          routesLoaded: false
        }));
        if (this.tab() === 'uebersicht') this.loadAllSectorRoutes();
        this.scrollToFragment();
      },
      error: () => {
        this.sectorsError = 'Sektoren konnten nicht geladen werden.';
        this.scrollToFragment();
      }
    });

    // Wetter für die Kalender-Rahmen (#352); das Backend hält es ohnehin 30 min zwischen
    this.weatherByDay = {};
    this.weatherService.getForArea(areaId).subscribe(w => {
      this.weatherByDay = Object.fromEntries((w?.days ?? []).map(d => [d.date, rainRisk(d)]));
    });

    this.areasService.getAppointmentsByArea(areaId).subscribe({
      next: (appointments) => {
        this.appointments = appointments;
        // Beitritts-Status kommt vom Server, damit er auch nach dem Neuladen stimmt
        this.subscribedIds = new Set(appointments.filter(a => a.isSubscribed).map(a => a.id));
      },
      error: () => { this.appointmentsError = 'Sessions konnten nicht geladen werden.'; }
    });
  }

  toggleSector(sector: SectorWithRoutes): void {
    sector.expanded = !sector.expanded;

    if (sector.expanded && sector.routes.length === 0 && !sector.routesLoaded && !sector.loadingRoutes) {
      this.loadRoutesForSector(sector);
    }
  }

  /** Admins dürfen im Gebiets-Explorer Sektorflächen einzeichnen (#370). */
  get isAdmin(): boolean {
    return this.authService.hasRole('admin');
  }

  /** Der Gebiets-Explorer braucht die Routen eines Sektors – nur einmal laden (#370). */
  ensureRoutes(sector: SectorWithRoutes): void {
    if (!sector.loadingRoutes && sector.routes.length === 0 && !sector.routesLoaded) {
      this.loadRoutesForSector(sector);
    }
  }

  loadRoutesForSector(sector: SectorWithRoutes): void {
    sector.loadingRoutes = true;

    this.areasService.getRoutesBySector(sector.id, this.gradeScale).subscribe({
      next: (routes) => {
        sector.routes = routes;
        sector.loadingRoutes = false;
        sector.routesLoaded = true;
      },
      error: () => { sector.loadingRoutes = false; }
    });

    // Topos parallel laden. Sie sind eine Ergänzung: Fehlt etwas, bleibt einfach die Routenliste.
    this.topoService.getSectorTopos(sector.id, this.gradeScale).subscribe({
      next: (topos) => sector.topos = topos,
      error: () => sector.topos = []
    });
  }

  /** Route aus der Liste im Topo hervorheben – nur wenn sie dort eingezeichnet ist. */
  highlightOnTopo(sector: SectorWithRoutes, route: ClimbingRoute): void {
    sector.highlightedRouteId = route.hasTopoLine ? route.id : null;
  }

  isLoggedIn(): boolean {
    return this.authService.isAuthenticated();
  }

  /**
   * Link von der Termin-Seite (/areas/:id#sektoren): nach dem Laden der Sektoren
   * direkt zum Abschnitt "Sektoren & Routen" springen.
   */
  private scrollToFragment(): void {
    const fragment = this.route.snapshot.fragment;
    if (!fragment) return;
    // Warten, bis Angular die Sektoren gerendert hat
    setTimeout(() => document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  isSubscribed(appointmentId: number): boolean {
    return this.subscribedIds.has(appointmentId);
  }

  isOwnAppointment(appointment: Appointment): boolean {
    return !!this.currentUserId && appointment.createdByUserId === this.currentUserId;
  }

  deleteAppointment(appointment: Appointment): void {
    const confirmed = window.confirm(`Session "${appointment.title}" wirklich löschen?`);
    if (!confirmed) {
      return;
    }

    this.appointmentActionError = '';
    this.deletingAppointmentId = appointment.id;

    this.areasService.deleteAppointment(appointment.id).subscribe({
      next: () => {
        this.appointments = this.appointments.filter(item => item.id !== appointment.id);
        this.subscribedIds.delete(appointment.id);
        this.deletingAppointmentId = null;
      },
      error: (error) => {
        console.error('Appointment delete error:', error);
        this.appointmentActionError = error.status === 401 || error.status === 403
          ? 'Du darfst nur eigene Sessions löschen.'
          : 'Session konnte nicht gelöscht werden.';
        this.deletingAppointmentId = null;
      }
    });
  }

  subscribe(appointment: Appointment): void {
    this.appointmentActionError = '';
    this.areasService.subscribeToAppointment(appointment.id).subscribe({
      next: () => {
        this.subscribedIds.add(appointment.id);
        appointment.participantCount = (appointment.participantCount ?? 0) + 1;
        this.reloadAppointmentDetail(appointment.id);
      },
      error: (error) => {
        this.appointmentActionError = error?.error?.error ?? 'Beitreten ist fehlgeschlagen.';
      }
    });
  }

  unsubscribe(appointment: Appointment): void {
    this.appointmentActionError = '';
    this.areasService.unsubscribeFromAppointment(appointment.id).subscribe({
      next: () => {
        this.subscribedIds.delete(appointment.id);
        appointment.participantCount = Math.max((appointment.participantCount ?? 1) - 1, 0);
        this.reloadAppointmentDetail(appointment.id);
      },
      error: () => {
        this.appointmentActionError = 'Austreten ist fehlgeschlagen.';
      }
    });
  }

  toggleAppointmentDetail(appointmentId: number): void {
    if (this.expandedAppointmentId === appointmentId) {
      this.expandedAppointmentId = null;
      return;
    }
    this.expandedAppointmentId = appointmentId;
    if (!this.appointmentDetails[appointmentId]) {
      this.loadAppointmentDetail(appointmentId);
    }
  }

  private loadAppointmentDetail(appointmentId: number): void {
    this.areasService.getAppointmentById(appointmentId, this.gradeScale).subscribe({
      next: (detail) => { this.appointmentDetails[appointmentId] = detail; },
      error: () => { this.appointmentDetailError[appointmentId] = 'Details konnten nicht geladen werden.'; }
    });
  }

  /** Teilnehmerliste und Durchschnittsgrad ändern sich beim Bei- und Austreten → gemerkte Details verwerfen. */
  private reloadAppointmentDetail(appointmentId: number): void {
    delete this.appointmentDetails[appointmentId];
    if (this.expandedAppointmentId === appointmentId) {
      this.loadAppointmentDetail(appointmentId);
    }
  }

  /** Feedback an das Team mit Bezug zu diesem Gebiet (#244, ersetzt die Kommentare). */
  openFeedback(): void {
    if (!this.area) return;
    this.feedbackService.show({ areaId: this.area.id, label: this.area.name });
  }

  /** Farbe des Grad-Kreises (siehe design-utils). */
  gradeClass(grade: string | null | undefined): string {
    return gradeClass(grade);
  }

  /** Buchstabe für den Sektor-Kopf: 0 → "A", 1 → "B" … */
  sectorLetter(index: number): string {
    return String.fromCharCode(65 + (index % 26));
  }

  /** Formatiert 1 → "01" für die Routen-Nummern. */
  pad(position: number): string {
    return position.toString().padStart(2, '0');
  }


  /** Pro Tag: Teilnehmer und Anzahl Termine für den Kalender (#352). */
  get calendarStats(): Record<string, DayStats> {
    const stats: Record<string, DayStats> = {};
    for (const a of this.appointments) {
      if (!a.date) continue;
      const s = stats[viennaDayKey(a.date)] ??= { people: 0, appointments: 0 };
      s.people += a.participantCount ?? 0;
      s.appointments += 1;
    }
    return stats;
  }

  /** Termine der Liste – nur der gewählte Tag, sonst alle. */
  get visibleAppointments(): Appointment[] {
    return this.selectedDay
      ? this.appointments.filter(a => a.date && viennaDayKey(a.date) === this.selectedDay)
      : this.appointments;
  }

  /** Tag anklicken wählt ihn aus, nochmal anklicken hebt die Auswahl auf. */
  selectCalendarDay(key: string): void {
    this.selectedDay = this.selectedDay === key ? null : key;
  }

  /** Monat wechseln (-1 / +1); die Tagesauswahl wird dabei aufgehoben. */
  shiftCalendarMonth(delta: number): void {
    const d = new Date(Date.UTC(this.calendarYear, this.calendarMonth + delta, 1));
    this.calendarYear = d.getUTCFullYear();
    this.calendarMonth = d.getUTCMonth();
    this.selectedDay = null;
  }

}
