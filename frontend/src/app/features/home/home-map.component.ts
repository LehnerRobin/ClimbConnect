import { Component, Input, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Area } from '../../../services/areas.service';
import { AuthService } from '../../../services/auth.service';
import { FavoritesService } from '../../../services/favorites.service';
import { WeatherMapComponent } from '../areas/weather-map.component';

/**
 * Interaktive Gebietskarte mit Wetter auf der Startseite (#390, Idee von Robin).
 * Steht vor „Beliebte Klettergebiete“ und wird von der Startseite erst geladen,
 * wenn man hinscrollt (@defer) – Leaflet und das Wetter bremsen den Seitenstart so nicht.
 * Schriften/Farben (--home-*) kommen von der Startseite.
 */
@Component({
  selector: 'app-home-map',
  standalone: true,
  imports: [RouterLink, WeatherMapComponent],
  template: `
    <section class="home-map" aria-labelledby="home-map-title">
      <app-weather-map [areas]="areas" [favoriteIds]="favoriteIds" height="520px">
        <div mapTitle>
          <p class="eyebrow">Karte</p>
          <h2 id="home-map-title" class="title">Wo ist es heute <em>trocken?</em></h2>
        </div>
      </app-weather-map>
      <p class="foot">
        Pin antippen → Name, nochmal → Gebiet.
        <a routerLink="/areas" [queryParams]="{ ansicht: 'karte' }">Große Karte mit Suche &amp; Filter →</a>
      </p>
    </section>
  `,
  styles: [`
    .home-map { display: grid; gap: 14px; padding: 112px 0 0; }
    .eyebrow {
      margin: 0 0 14px; font-size: 12px; font-weight: 800; letter-spacing: 0.28em;
      text-transform: uppercase; color: var(--home-rust, #A8431B);
    }
    .title {
      margin: 0; font-family: var(--home-serif, Georgia, serif); font-weight: var(--weight-title);
      font-size: clamp(var(--text-h2), 2.4vw, 36px); line-height: 0.95; letter-spacing: -0.045em;
      color: var(--home-text, #1C1A16);
    }
    .title em { font-weight: 400; color: var(--home-rust, #A8431B); }
    .foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 20px; margin: 0; font-size: 14px; color: var(--home-muted, #3F3B33); }
    .foot a { font-weight: 800; color: var(--home-text, #1C1A16); }
  `]
})
export class HomeMapComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly favorites = inject(FavoritesService);

  /** Alle Gebiete (ohne Koordinaten werden von der Karte übersprungen). */
  @Input() areas: Area[] = [];
  /** Favoriten des angemeldeten Users – auf der Karte orange. */
  favoriteIds: number[] = [];

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) this.favorites.fetchIds().subscribe(ids => this.favoriteIds = ids);
  }
}
