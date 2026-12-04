import { ExploreSwitchComponent } from '../../shared/explore-switch.component';
import { Component, OnInit, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Area, AreaSort, AreasService } from '../../../services/areas.service';
import { UserService } from '../../../services/user.service';
import { FavoritesService } from '../../../services/favorites.service';
import { AreaMapComponent } from './area-map.component';
import { PageBandComponent } from '../../shared/page-band.component';
import { areaImage, showAreaFallbackPhoto } from '../../shared/design-utils';
import { gradeGroupsLabel } from '../../shared/grade-groups';
import { ActivatedRoute, Router } from '@angular/router';
import { AreaWeatherSummary, RISK_TEXT, RainRisk, WeatherService, dayLabel, rainRisk } from '../../../services/weather.service';
import { RISK_COLOR } from './map-pins';

@Component({
  selector: 'app-areas-page',
  standalone: true,
  imports: [RouterLink, FormsModule, CommonModule, AreaMapComponent, PageBandComponent, ExploreSwitchComponent],
  templateUrl: './areas-page.component.html',
  styleUrl: './areas-page.component.css',
})
export class AreasPageComponent implements OnInit {

  private areasService = inject(AreasService);
  private userService = inject(UserService);
  favoritesService = inject(FavoritesService);
  private weatherService = inject(WeatherService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /** Ansicht (#380): Liste oder Karte – steht in der URL (?ansicht=karte), damit Zurück/Teilen klappt. */
  view: 'list' | 'map' = 'list';
  /** Wetter aller Gebiete für 3 Tage; wird erst geladen, wenn die Karte geöffnet wird. */
  private weather: AreaWeatherSummary[] | null = null;
  /** Welcher Tag auf der Karte (0 = heute, 1 = morgen, 2 = übermorgen). */
  mapDay = 0;
  readonly riskText = RISK_TEXT;
  readonly riskColor = RISK_COLOR;
  readonly risks: RainRisk[] = ['dry', 'maybe', 'rain'];

  /** Gemeinsame Bild-Helfer aus design-utils, damit das Template sie aufrufen kann. */
  readonly areaImage = areaImage;
  readonly showAreaFallbackPhoto = showAreaFallbackPhoto;

  showOnlyFavorites = false;

  /** Reihenfolge der Liste (#360) – Standard nach Ø-Schwierigkeit, leicht zuerst. */
  sort: AreaSort = 'easy';
  /** Skala des Users für den Ø-Grad. */
  private scale = 'french';
  readonly gradeGroupsLabel = gradeGroupsLabel;

  areas: Area[] = [];
  loading = true;
  errorMessage = '';
  searchTerm = '';
  private searchDebounce?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(q => {
      this.view = q.get('ansicht') === 'karte' ? 'map' : 'list';
      if (this.view === 'map') this.loadWeather();
    });
    this.userService.getPreferredScale().subscribe(scale => {
      this.scale = scale;
      this.loadAreas();
    });
  }

  /** Zwischen Liste und Karte wechseln (merkt sich die Wahl in der URL). */
  setView(view: 'list' | 'map'): void {
    this.router.navigate([], { queryParams: { ansicht: view === 'map' ? 'karte' : null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  private loadWeather(): void {
    if (this.weather) return;
    this.weather = [];
    this.weatherService.getAllAreas(3).subscribe(w => { this.weather = w; this.updateMapWeather(); });
  }

  /** Tage, für die es Wetter gibt – für die Tag-Auswahl über der Karte. */
  get weatherDays(): { index: number; label: string }[] {
    const first = this.weather?.find(w => w.days.length > 0);
    return (first?.days ?? []).map((d, index) => ({ index, label: dayLabel(d.date) }));
  }

  /** Ampel pro Gebiet für den gewählten Tag – als Feld, damit die Karte nur bei Änderungen neu zeichnet. */
  mapWeather: Record<number, RainRisk> = {};

  /** Anderen Tag auf der Karte zeigen. */
  selectMapDay(index: number): void {
    this.mapDay = index;
    this.updateMapWeather();
  }

  private updateMapWeather(): void {
    const out: Record<number, RainRisk> = {};
    for (const w of this.weather ?? []) {
      const day = w.days[this.mapDay];
      if (day) out[w.areaId] = rainRisk(day);
    }
    this.mapWeather = out;
  }

  /** Wie viele Gebiete haben (noch) keine Koordinaten – fehlen auf der Karte. */
  get areasWithoutCoords(): number {
    return this.displayedAreas.filter(a => a.latitude == null || a.longitude == null).length;
  }

  /** Andere Reihenfolge gewählt → neu laden (sortiert wird im Backend). */
  changeSort(sort: AreaSort): void {
    this.sort = sort;
    this.loadAreas();
  }

  get totalVisitorsToday(): number {
    return this.areas.reduce((sum, area) => sum + (area.todayVisitors ?? 0), 0);
  }

  get totalAppointmentsToday(): number {
    return this.areas.reduce((sum, area) => sum + (area.todayAppointments ?? 0), 0);
  }

  /** Leute, die in den nächsten 7 Tagen (ab morgen) in eines der Gebiete wollen (#239). */
  get totalVisitorsNextWeek(): number {
    return this.areas.reduce((sum, area) => sum + (area.nextWeekVisitors ?? 0), 0);
  }

  /** Text für die Gebietskarte, z. B. "Nächste 7 Tage: 12 Leute" (#239). */
  nextWeekLabel(area: Area): string {
    const people = area.nextWeekVisitors ?? 0;
    if (people === 0) return 'Nächste 7 Tage: noch niemand';
    return `Nächste 7 Tage: ${people} ${people === 1 ? 'Person' : 'Leute'}`;
  }

  loadAreas(search = this.searchTerm): void {
    this.loading = true;
    this.errorMessage = '';

    const trimmedSearch = search.trim();

    this.areasService.getAreas(trimmedSearch || undefined, this.sort, this.scale).subscribe({
      next: (areas) => {
        this.areas = areas;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Gebiete konnten nicht geladen werden.';
        this.loading = false;
      }
    });
  }

  searchAreas(): void {
    this.cancelSearchDebounce();
    this.loadAreas(this.searchTerm);
  }

  onSearchInput(value: string): void {
    this.searchTerm = value;
    this.cancelSearchDebounce();

    this.searchDebounce = setTimeout(() => {
      this.loadAreas(this.searchTerm);
    }, 350);
  }

  clearSearch(): void {
    this.cancelSearchDebounce();
    this.searchTerm = '';
    this.loadAreas('');
  }

  private cancelSearchDebounce(): void {
    if (this.searchDebounce) {
      clearTimeout(this.searchDebounce);
      this.searchDebounce = undefined;
    }
  }

  getInitial(area: Area): string {
    return area.name?.trim().charAt(0).toUpperCase() || '?';
  }


  get displayedAreas(): Area[] {
    if (!this.showOnlyFavorites) return this.areas;
    return this.areas.filter(a => this.favoritesService.isFavorite(a.id));
  }

  /**
   * Favoriten für die Karte. computed() statt direkt favoritesService.favoriteIds im
   * Template: der Getter liefert jedes Mal ein neues Array, und die Karte würde bei jeder
   * Änderungserkennung alle Marker neu zeichnen. So gibt es nur bei einer Änderung ein neues.
   */
  favoriteIds = computed(() => [...this.favoritesService.ids()]);

  toggleFavorite(event: Event, areaId: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.favoritesService.toggle(areaId);
  }
}
