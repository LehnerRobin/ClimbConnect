import { Component, Input, OnChanges, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Appointment, Area, AreasService } from '../../../services/areas.service';
import { AuthService } from '../../../services/auth.service';
import { FavoritesService } from '../../../services/favorites.service';
import { ProjectRoute, UserService } from '../../../services/user.service';
import { DailyWeather, WeatherService, dayLabel, rainRisk, weatherIcon } from '../../../services/weather.service';
import { viennaDayKey } from '../../shared/vienna-date';
import { WeatherIconComponent } from '../../shared/weather-icon.component';
import { DudesComponent } from '../../shared/dudes.component';
import {
  WeekendArea, dryWeekendAreas, nextOwnSession, sessionsForProjects,
  weatherForDay, weekendCandidates, weekendDays, worstRisk
} from './home-dashboard';

/**
 * „Dein Überblick“ auf der Startseite – nur für angemeldete User (#379):
 * 1. nächste eigene Session mit Wetter – ohne Session „Trocken am Wochenende“
 * 2. eigene offene Projekte
 * 3. offene Sessions in Gebieten, in denen man Projekte hat
 */
@Component({
  selector: 'app-home-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe, DudesComponent, WeatherIconComponent],
  template: `
    <section class="dash" aria-labelledby="dash-title">
      <div class="cc-section-head">
        <div>
          <p class="cc-eyebrow">Für dich</p>
          <h2 id="dash-title" class="cc-h2">Dein <em>Überblick</em></h2>
        </div>
      </div>

      @if (loading) {
        <p class="dash-empty">Wird geladen…</p>
      } @else {
        <div class="dash-grid">

          <!-- 1. Nächste Session mit Wetter – oder Trocken am Wochenende -->
          @if (session; as s) {
            <article class="cc-card dash-card">
              <p class="cc-eyebrow">Deine nächste Session</p>
              <h3 class="cc-h3"><a [routerLink]="['/appointments', s.id]">{{ s.title }}</a></h3>
              <p class="meta">{{ s.date | date:'EEE dd.MM., HH:mm' }} · {{ s.areaName }}</p>
              @if (sessionWeather; as w) {
                <p class="weather" [class]="'weather ' + risk(w)">
                  <span class="w-icon"><app-weather-icon [kind]="icon(w.weatherCode)" /></span>
                  <span><strong>{{ riskText[risk(w)] }}</strong> · {{ w.description }},
                    {{ w.tempMax | number:'1.0-0' }}° · <app-weather-icon kind="tropfen" /> {{ w.precipitationProbability ?? 0 }}%</span>
                </p>
              } @else {
                <p class="hint">Wetter gibt's ab 7 Tage vorher.</p>
              }
              <app-dudes [count]="s.participantCount" [min]="s.minParticipants" [max]="s.maxParticipants" [subscribed]="true" />
            </article>
          } @else {
            <article class="cc-card dash-card">
              <p class="cc-eyebrow">Keine Session geplant</p>
              <h3 class="cc-h3">Trocken am <em>Wochenende</em></h3>
              @if (weekend.length > 0) {
                <ul class="weekend">
                  @for (a of weekend; track a.areaId) {
                    <li>
                      <a [routerLink]="['/areas', a.areaId]" [class]="'wk ' + worst(a.days)">
                        <span class="wk-name">{{ a.areaName }} @if (a.personal) { <span class="star" title="Favorit oder Projekt">★</span> }</span>
                        <span class="wk-days">
                          @for (d of a.days; track d.date) {
                            <span class="wk-day" [attr.aria-label]="label(d.date) + ': ' + riskText[risk(d)]">{{ label(d.date) }} <app-weather-icon [kind]="icon(d.weatherCode)" /></span>
                          }
                        </span>
                      </a>
                    </li>
                  }
                </ul>
              } @else if (weekendChecked) {
                <p class="hint">Am Wochenende ist es in deinen Gebieten nass oder zu kalt.</p>
              } @else {
                <p class="hint">Für deine Gebiete gibt's noch keine Wettervorhersage.</p>
              }
              <a class="cc-btn cc-btn-sm" routerLink="/appointments">Session planen</a>
            </article>
          }

          <!-- 2. Eigene Projekte -->
          <article class="cc-card dash-card">
            <p class="cc-eyebrow">Offen</p>
            <h3 class="cc-h3">Deine <em>Projekte</em></h3>
            @if (projects.length > 0) {
              <ul class="list">
                @for (p of projects.slice(0, 4); track p.routeId) {
                  <li>
                    <a [routerLink]="['/routes', p.routeId]">
                      <strong>{{ p.routeName }}</strong> @if (p.grade) { <span class="grade">{{ p.grade }}</span> }
                      <small>{{ p.areaName }} · {{ p.attempts }} {{ p.attempts === 1 ? 'Versuch' : 'Versuche' }}</small>
                    </a>
                  </li>
                }
              </ul>
              @if (projects.length > 4) { <a class="more" routerLink="/logbook">Alle {{ projects.length }} im Logbuch →</a> }
            } @else {
              <p class="hint">Noch keine offenen Projekte. Trag bei einer Route „Projekt“ ein, dann siehst du sie hier.</p>
            }
          </article>

          <!-- 3. Sessions in Gebieten mit eigenen Projekten -->
          <article class="cc-card dash-card">
            <p class="cc-eyebrow">Für deine Projekte</p>
            <h3 class="cc-h3">Sessions, die <em>Leute brauchen</em></h3>
            @if (projectSessions.length > 0) {
              <ul class="list">
                @for (a of projectSessions; track a.id) {
                  <li>
                    <a [routerLink]="['/appointments', a.id]">
                      <strong>{{ a.title }}</strong>
                      <small>{{ a.date | date:'EEE dd.MM., HH:mm' }} · {{ a.areaName }}</small>
                      <app-dudes [count]="a.participantCount" [min]="a.minParticipants" [max]="a.maxParticipants" />
                    </a>
                  </li>
                }
              </ul>
            } @else if (projects.length > 0) {
              <p class="hint">Gerade keine offene Session in deinen Projekt-Gebieten.</p>
            } @else {
              <p class="hint">Sobald du Projekte hast, zeigen wir dir hier Sessions in diesen Gebieten.</p>
            }
          </article>

        </div>
      }
    </section>
  `,
  styles: [`
    .dash { display: grid; gap: 20px; margin-bottom: 56px; }
    .dash-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
    .dash-card { display: grid; gap: 10px; align-content: start; container-type: inline-size; min-width: 0; }
    .dash-card h3 a, .list a { color: inherit; text-decoration: none; }
    .dash-card h3 a:hover { text-decoration: underline; }
    .meta, .hint, .dash-empty { margin: 0; color: var(--ink-500, #756C53); font-size: 14px; }
    .weather { display: flex; align-items: center; gap: 10px; margin: 0; padding: 8px 12px; border-radius: 12px; border: 2px solid; font-size: clamp(12.5px, 4.5cqi, 14px); }
    .w-icon { font-size: clamp(18px, 8cqi, 24px); }
    .dry   { border-color: var(--pine-500, #3E6B49); background: var(--pine-100, #DCE8DA); }
    .maybe { border-color: #D98A1E; background: #FBEBD3; }
    .rain  { border-color: #B3261E; background: #F6DAD7; }
    .weekend, .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    .wk { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 8px; padding: 8px 12px; border-radius: 12px; border: 2px solid; color: inherit; text-decoration: none; font-size: clamp(12.5px, 4.5cqi, 14px); }
    .wk-name { font-weight: 700; }
    .wk-days { display: flex; gap: 10px; white-space: nowrap; }
    /* Symbol etwas größer als die kleine Schrift, sonst wird die Linie zu dünn (#622) */
    .wk-day { display: inline-flex; align-items: center; gap: 4px; }
    .wk-day app-weather-icon { font-size: 1.4em; }
    .star { color: var(--amber-600, #C77A1F); }
    .list a { display: grid; gap: 2px; padding: 8px 10px; border-radius: 10px; background: var(--paper-50, #F6F2EA); }
    .list a:hover { background: var(--paper-100, #EFE8DA); }
    .list small { color: var(--ink-500, #756C53); }
    .grade { margin-left: 6px; font-weight: 700; color: var(--amber-600, #C77A1F); }
    .more { font-size: 14px; font-weight: 700; }
    .cc-btn { justify-self: start; }
  `]
})
export class HomeDashboardComponent implements OnChanges {
  private readonly areasService = inject(AreasService);
  private readonly auth = inject(AuthService);
  private readonly favorites = inject(FavoritesService);
  private readonly userService = inject(UserService);
  private readonly weather = inject(WeatherService);

  /** Alle Gebiete, beliebteste zuerst – zum Auffüllen von „Trocken am Wochenende“ und für Namen. */
  @Input() areas: Area[] = [];

  loading = true;
  session: Appointment | null = null;
  sessionWeather: DailyWeather | null = null;
  weekend: WeekendArea[] = [];
  /** True, wenn für mindestens ein Gebiet eine Wochenend-Vorhersage da war. */
  weekendChecked = false;
  projects: ProjectRoute[] = [];
  projectSessions: Appointment[] = [];

  private started = false;

  readonly icon = weatherIcon;
  readonly risk = rainRisk;
  readonly worst = worstRisk;
  readonly label = (d: string) => dayLabel(d);
  readonly riskText = { dry: 'Trocken', maybe: 'Regen/Frost möglich', rain: 'Regentag/Eis' };

  ngOnChanges(): void {
    // Erst laden, wenn die Gebietsliste da ist (kommt von der Startseite)
    if (this.started || this.areas.length === 0) return;
    this.started = true;
    this.load();
  }

  private load(): void {
    const userId = this.auth.getUserId();
    if (userId == null) { this.loading = false; return; }

    forkJoin({
      mine: this.areasService.getMyAppointments().pipe(catchError(() => of([] as Appointment[]))),
      upcoming: this.areasService.getUpcomingAppointments(50).pipe(catchError(() => of([] as Appointment[]))),
      projects: this.userService.getPreferredScale().pipe(
        switchMap(scale => this.userService.getStats(userId, scale)),
        map(s => s.projectRoutes ?? []),
        catchError(() => of([] as ProjectRoute[]))
      ),
      favorites: this.favorites.fetchIds()
    }).subscribe(({ mine, upcoming, projects, favorites }) => {
      this.projects = projects;
      this.projectSessions = sessionsForProjects(upcoming, projects, userId);
      this.session = nextOwnSession(mine);

      if (this.session?.areaId != null && this.session.date) {
        const day = viennaDayKey(this.session.date);
        this.weather.getForArea(this.session.areaId).subscribe(w => {
          this.sessionWeather = weatherForDay(w?.days, day);
          this.loading = false;
        });
      } else {
        this.loadWeekend([...favorites, ...projects.map(p => p.areaId)]);
      }
    });
  }

  /** Wetter für Favoriten/Projekt-Gebiete (+ beliebte) holen und die trockenen auswählen. */
  private loadWeekend(personalIds: number[]): void {
    const withCoords = this.areas.filter(a => a.latitude != null && a.longitude != null);
    const known = new Set(withCoords.map(a => a.id));
    const candidates = weekendCandidates(personalIds.filter(id => known.has(id)), withCoords.map(a => a.id));
    if (candidates.length === 0) { this.loading = false; return; }

    const days = weekendDays();
    const names = new Map(this.areas.map(a => [a.id, a.name]));
    forkJoin(candidates.map(c => this.weather.getForArea(c.id).pipe(map(w => ({
      areaId: c.id,
      areaName: names.get(c.id) ?? '',
      personal: c.personal,
      days: days.map(d => weatherForDay(w?.days, d)).filter((d): d is DailyWeather => d != null)
    }))))).subscribe(list => {
      this.weekendChecked = list.some(a => a.days.length > 0);
      this.weekend = dryWeekendAreas(list);
      this.loading = false;
    });
  }
}
