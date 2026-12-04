import { Component, Input, OnChanges, OnDestroy, ElementRef, ViewChild, AfterViewInit, SimpleChanges } from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { Area } from '../../../services/areas.service';
import { RainRisk } from '../../../services/weather.service';
import { overlapOffsets, pinLook, pinSvg, showAllLabels } from './map-pins';

// Eigene Pins als SVG (divIcon) statt des blauen Leaflet-Markers – siehe map-pins.ts.
// Das HTML ist fest im Code und enthält keine Nutzerdaten.

/**
 * Zeigt alle Gebiete mit Koordinaten auf einer Leaflet-Karte an. Klick auf einen Marker öffnet die
 * Gebiets-Detailseite. Der Punkt im Pin zeigt das Wetter (#380), gesperrte Gebiete sind grau mit Kreuz.
 */
@Component({
  selector: 'app-area-map',
  standalone: true,
  templateUrl: './area-map.component.html',
  styleUrl: './area-map.component.css'
})
export class AreaMapComponent implements AfterViewInit, OnChanges, OnDestroy {

  @Input() areas: Area[] = [];

  /** IDs der Favoriten-Gebiete – bekommen einen eigenen Pin. */
  @Input() favoriteIds: number[] = [];

  /** Wetter-Ampel pro Gebiets-Id für den gewählten Tag (#380); fehlt ein Gebiet, bleibt der Punkt hell. */
  @Input() weather: Record<number, RainRisk> = {};

  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef<HTMLDivElement>;

  private map?: L.Map;
  private markers = new Map<number, L.Marker>();
  private viewReady = false;

  constructor(private router: Router) {}

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.initMap();
    this.renderMarkers();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.viewReady) return;
    if (changes['areas']) {
      this.renderMarkers();
    } else if (changes['favoriteIds'] || changes['weather']) {
      // Nur die Pins austauschen – kein neues Zoomen, die Karte bleibt, wo sie ist
      this.markers.forEach((marker, areaId) => marker.setIcon(this.iconFor(areaId)));
    }
  }

  /** Seitliche Verschiebung (px) für Pins mit gleichen Koordinaten. */
  private offsets = new Map<number, number>();

  /** Pin passend zu Wetter, Sperre und Favorit (siehe map-pins.ts). */
  private iconFor(areaId: number): L.DivIcon {
    const dx = this.offsets.get(areaId) ?? 0;
    const area = this.areas.find(a => a.id === areaId);
    const look = pinLook(this.weather[areaId], !!area?.isClosed, this.favoriteIds.includes(areaId));
    const [w, h] = look.favorite ? [30, 39] : [26, 34];
    return L.divIcon({
      className: 'area-pin' + (look.closed ? ' area-pin-closed' : ''),
      html: pinSvg(look),
      iconSize: [w, h],
      iconAnchor: [w / 2 - dx, h],
      // Bei nebeneinanderliegenden Pins steht das Etikett seitlich, sonst darüber
      tooltipAnchor: dx < 0 ? [dx - w / 2, -h / 2] : dx > 0 ? [dx + w / 2, -h / 2] : [0, -h - 2]
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private initMap(): void {
    // Mittelpunkt Oberösterreich als Standardansicht, bevor Marker das Zoomen übernehmen
    this.map = L.map(this.mapContainer.nativeElement).setView([48.1, 14.2], 8);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18
    }).addTo(this.map);

    // Namen beim Rein-/Rauszoomen ein- bzw. ausblenden (#385)
    this.map.on('zoomend', () => this.updateLabels());
  }

  /** Am Handy zuletzt angetippter Pin – der zweite Tipp darauf öffnet das Gebiet. */
  private tappedId: number | null = null;

  /** Sind gerade alle Namen dauerhaft sichtbar? */
  private labelsPermanent = true;

  /**
   * Schilder neu anbringen, wenn sich „alle Namen zeigen“ ändert (Leaflet kann permanent
   * nicht nachträglich umstellen).
   */
  private updateLabels(force = false): void {
    if (!this.map) return;
    const permanent = showAllLabels(this.map.getZoom(), this.markers.size);
    if (!force && permanent === this.labelsPermanent) return;
    this.labelsPermanent = permanent;
    this.markers.forEach((marker, areaId) => {
      const area = this.areas.find(a => a.id === areaId);
      if (!area) return;
      const label = area.isClosed ? `${area.name} · gesperrt` : area.name;
      marker.unbindTooltip().bindTooltip(this.createTooltipContent(label), {
        direction: this.tooltipDirection(area.id),
        permanent,
        className: 'area-tooltip'
      });
    });
  }

  private renderMarkers(): void {
    if (!this.map) return;

    this.markers.forEach(marker => marker.remove());
    this.markers.clear();

    const areasWithCoords = this.areas.filter(a => a.latitude != null && a.longitude != null);
    if (areasWithCoords.length === 0) return;

    // Gebiete mit gleichem Parkplatz nebeneinander zeigen, sonst liegen die Pins übereinander
    this.offsets = overlapOffsets(areasWithCoords.map(a => ({ id: a.id, lat: a.latitude!, lon: a.longitude! })));

    for (const area of areasWithCoords) {
      const marker = L.marker([area.latitude!, area.longitude!], { icon: this.iconFor(area.id) }).addTo(this.map);

      // Am Handy gibt es kein Drüberfahren: Sind die Namen ausgeblendet, zeigt der erste
      // Tipp den Namen, erst der zweite öffnet das Gebiet
      marker.on('click', (e: L.LeafletMouseEvent) => {
        const touch = (e.originalEvent as PointerEvent | undefined)?.pointerType === 'touch';
        if (touch && !this.labelsPermanent && this.tappedId !== area.id) {
          // Leaflet schließt das Schild vor jedem Klick selbst – daher merken wir uns den Pin
          this.tappedId = area.id;
          marker.openTooltip();
          return;
        }
        this.tappedId = null;
        this.router.navigate(['/areas', area.id]);
      });
      this.markers.set(area.id, marker);
    }

    const bounds = L.latLngBounds(areasWithCoords.map(a => [a.latitude!, a.longitude!] as [number, number]));
    this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    // Gesperrt steht beim Namen dabei; dauerhaft nur bei wenigen Pins oder genug Zoom
    this.updateLabels(true);
  }

  /** Etikett links/rechts für nebeneinanderliegende Pins, sonst oben. */
  private tooltipDirection(areaId: number): L.Direction {
    const dx = this.offsets.get(areaId) ?? 0;
    return dx < 0 ? 'left' : dx > 0 ? 'right' : 'top';
  }

  /** Baut den Tooltip-Inhalt als reines Text-Element, damit der Gebietsname nie als HTML ausgeführt wird. */
  private createTooltipContent(name: string): HTMLElement {
    const label = document.createElement('span');
    label.textContent = name;
    return label;
  }
}
