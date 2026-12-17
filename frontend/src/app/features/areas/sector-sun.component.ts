import { Component, Input, OnChanges, inject } from '@angular/core';
import { AreasService } from '../../../services/areas.service';
import { WeatherIconComponent } from '../../shared/weather-icon.component';
import { SectorSun, compassLabel, formatSunWindows } from '../../shared/sun';

/**
 * Sonne oder Schatten (#323): zeigt beim aufgeklappten Sektor, wann die Sonne heute auf die
 * Wand scheint, dazu klein Sommer/Winter und den Hinweis, dass Gelände nicht berücksichtigt ist.
 * Ohne Ausrichtung oder Koordinaten zeigt die Komponente nichts.
 */
@Component({
  selector: 'app-sector-sun',
  standalone: true,
  imports: [WeatherIconComponent],
  template: `
    @if (sun?.available) {
      <div class="sector-sun" role="note">
        <p class="sun-today">
          <app-weather-icon [kind]="sun!.today.length ? 'sonne' : 'wolke'" />
          <strong>Heute {{ sun!.today.length ? 'ca. ' : '' }}{{ text(sun!.today) }}</strong>
          @if (direction) { <span class="sun-dir">· Wand schaut nach {{ direction }}</span> }
        </p>
        <p class="sun-seasons">
          Sommer (21.6.): {{ text(sun!.summer) }} · Winter (21.12.): {{ text(sun!.winter) }}
        </p>
        <p class="sun-hint">Berechnet, ohne Berge und Bäume – vor Ort kann es früher Schatten geben.</p>
      </div>
    }
  `,
  styles: [`
    .sector-sun { margin: 0 0 14px; padding: 10px 14px; border-radius: 12px; background: #FBF3E4; display: grid; gap: 4px; }
    .sector-sun p { margin: 0; }
    .sun-today { font-size: 15px; display: flex; flex-wrap: wrap; gap: 6px; align-items: baseline; }
    .sun-dir { font-size: 13px; color: #6B655B; }
    .sun-seasons { font-size: 13px; color: #5A544A; }
    .sun-hint { font-size: 12px; color: #6B655B; }
  `]
})
export class SectorSunComponent implements OnChanges {
  private areas = inject(AreasService);

  @Input({ required: true }) sectorId!: number;
  /** Ausrichtung des Sektors – ohne wird gar nicht erst gefragt. */
  @Input() orientation: number | null | undefined = null;

  sun: SectorSun | null = null;
  readonly text = formatSunWindows;

  get direction(): string | null {
    return compassLabel(this.sun?.orientation ?? this.orientation);
  }

  ngOnChanges(): void {
    this.sun = null;
    if (this.orientation == null) return;
    // Fehler (z. B. offline) einfach ausblenden – die Sonnenzeit ist eine Zusatzinfo
    this.areas.getSectorSun(this.sectorId).subscribe({ next: sun => this.sun = sun, error: () => this.sun = null });
  }
}
