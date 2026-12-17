import { ExploreSwitchComponent } from '../../shared/explore-switch.component';
import { AreaTextPipe } from '../../shared/area-text';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Area, AreaSort, AreasService } from '../../../services/areas.service';
import { UserService } from '../../../services/user.service';
import { FavoritesService } from '../../../services/favorites.service';
import { PageBandComponent } from '../../shared/page-band.component';
import { areaImage, hasAreaPhoto, softHyphenate } from '../../shared/design-utils';
import { gradeGroupsLabel } from '../../shared/grade-groups';
import { ActivatedRoute, Router } from '@angular/router';
import { WeatherMapComponent } from './weather-map.component';
import { SkeletonComponent } from '../../shared/skeleton.component';

@Component({
  selector: 'app-areas-page',
  standalone: true,
  imports: [RouterLink, FormsModule, CommonModule, PageBandComponent, ExploreSwitchComponent, WeatherMapComponent, SkeletonComponent, AreaTextPipe],
  templateUrl: './areas-page.component.html',
  styleUrl: './areas-page.component.css',
})
export class AreasPageComponent implements OnInit {

  private areasService = inject(AreasService);
  private userService = inject(UserService);
  favoritesService = inject(FavoritesService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /** Ansicht (#380): Liste oder Karte – steht in der URL (?ansicht=karte), damit Zurück/Teilen klappt. */
  view: 'list' | 'map' = 'list';
  /** Gemeinsame Bild-Helfer aus design-utils, damit das Template sie aufrufen kann. */
  /** Eigenes oder über den Namen passendes Gebietsfoto (Fels-Look, design-utils). */
  readonly areaImage = areaImage;
  /** Lange Gebietsnamen an Wortteilen trennbar machen (#603). */
  readonly softHyphenate = softHyphenate;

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
  /**
   * Aktivitätszeile der Karte ohne Nullen (#497): z. B. „2 Termine heute · Nächste 7 Tage: 3 Leute“,
   * nur ein Teil, oder leer – dann zeigt die Karte keine Zeile.
   */
  activityLine(area: Area): string {
    const parts: string[] = [];
    const today = area.todayAppointments ?? 0;
    if (today > 0) parts.push(`${today} ${today === 1 ? 'Session' : 'Sessions'} heute`);
    if ((area.nextWeekVisitors ?? 0) > 0) parts.push(this.nextWeekLabel(area));
    return parts.join(' · ');
  }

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

  /** Gebiete, deren eigenes Foto nicht geladen werden konnte → Berg-Fläche zeigen (#495). */
  private readonly failedPhotos = signal(new Set<number>());

  /** Eigenes Foto zeigen? Nur wenn es eins gibt und es nicht schon fehlgeschlagen ist (#495). */
  showPhoto(area: Area): boolean {
    // Hochgeladenes Foto oder das mitgelieferte Foto genau dieses Gebiets (Fels-Look) –
    // sonst bleibt die ruhige Fläche mit Berg-Symbol (#495)
    return hasAreaPhoto(area) && !this.failedPhotos().has(area.id);
  }

  /** Foto lädt nicht (Fehler-Event des Bildes) → für dieses Gebiet die Berg-Fläche zeigen. */
  photoFailed(areaId: number): void {
    this.failedPhotos.update(ids => new Set(ids).add(areaId));
  }

  /** Anzahl Routen = Summe der Routen je Gradbereich (#495) – kein eigenes API-Feld nötig. */
  routeCount(area: Area): number {
    return (area.gradeGroups ?? []).reduce((sum, g) => sum + g.count, 0);
  }

  toggleFavorite(event: Event, areaId: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.favoritesService.toggle(areaId);
  }
}
