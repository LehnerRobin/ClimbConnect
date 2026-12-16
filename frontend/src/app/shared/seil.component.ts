import {
  AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, signal, viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/** Ein Punkt der Zeichnung: [x, y] in Pixel, Ursprung ist die Hüfte des Männchens. */
type Punkt = [number, number];

/** Länge einer kompletten Kletterbewegung (beide Seiten einmal) in Pixel. */
const SCHRITT = 52;

/** Abstand des Umlenkers vom oberen Seitenrand. */
const OBEN = 92;

/** Auf welchen Seiten das Seil zu sehen ist: überall, nur am PC oder gar nicht. */
export function seilAnzeige(url: string): 'immer' | 'nur-pc' | 'nie' {
  const pfad = url.split(/[?#]/)[0];
  if (pfad === '/' || pfad === '/home') return 'immer';
  if (pfad === '/admin' || pfad.startsWith('/admin/')) return 'nie';
  return 'nur-pc';
}

/**
 * Ellbogen bzw. Knie: der Punkt, an dem ein Arm/Bein aus zwei gleich langen Stücken
 * zwischen a und b knickt. `seite` (1 oder -1) bestimmt, in welche Richtung.
 */
export function gelenk(a: Punkt, b: Punkt, laenge: number, seite: 1 | -1): Punkt {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const abstand = Math.hypot(dx, dy) || 1;
  const d = Math.min(2 * laenge - 0.01, abstand);
  const hoehe = Math.sqrt(laenge * laenge - d * d / 4);
  return [
    (a[0] + b[0]) / 2 - dy / abstand * hoehe * seite,
    (a[1] + b[1]) / 2 + dx / abstand * hoehe * seite
  ];
}

/**
 * Verschiebung von Hand/Fuß im Ablauf 0…1: In der ersten Hälfte bleibt der Griff am Fels
 * stehen, während der Körper vorbeizieht, in der zweiten Hälfte wird umgegriffen.
 */
export function griff(ablauf: number): number {
  const v = ((ablauf % 1) + 1) % 1;
  return v < 0.5 ? 13 - 52 * v : -13 + 52 * (v - 0.5);
}

/**
 * Kletterseil am linken Rand der ganzen Seite: oben der Umlenker, daran ein kleines
 * Strichmännchen, das beim Scrollen mit hinunter- und hinaufklettert (linke Hand mit
 * rechtem Bein, dann umgekehrt). Unten steht es auf dem Footer.
 *
 * Reine Dekoration: für Screenreader unsichtbar und nicht anklickbar. Läuft außerhalb der
 * Angular-Zone, damit Scrollen keine Change Detection auslöst. Bei „Weniger Bewegung“
 * springt das Männchen ohne Animation an seine Stelle.
 *
 * Position und Größe kommen aus src/fels.css (--seil-x, --seil-faktor).
 */
@Component({
  selector: 'app-seil',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[class.nur-pc]': "anzeige() === 'nur-pc'",
    '[class.nie]': "anzeige() === 'nie'"
  },
  template: `
    <div class="strang links" #links></div>
    <div class="strang rechts" #rechts></div>
    <img class="umlenker" src="/assets/fels/umlenker.png" alt="" width="220" height="280">
    <svg class="figur" #figur>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path #umriss stroke="#fff" stroke-opacity=".75" stroke-width="6.5"/>
        <path #koerper stroke="#15181c" stroke-width="3.2"/>
      </g>
      <circle #kopf r="5.6" fill="#15181c" stroke="#fff" stroke-opacity=".75" stroke-width="1.6"/>
      <path #gurt stroke="#f47a16" stroke-width="3.4" stroke-linecap="round"/>
    </svg>
  `,
  styles: [`
    :host { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
    :host(.nie) { display: none; }
    :host > * { position: absolute; }

    .umlenker {
      top: 92px;
      left: calc(var(--seil-x) - 110px * var(--seil-faktor));
      width: calc(220px * var(--seil-faktor));
      height: auto;
      max-width: none;
    }

    /* Ein Seilstück (28 px) wird gekachelt; die Maske lässt den Schatten unten weich auslaufen */
    .strang {
      top: calc(92px + 280px * var(--seil-faktor) - 1px);
      width: calc(64px * var(--seil-faktor));
      background-size: 100% calc(28px * var(--seil-faktor));
      -webkit-mask: linear-gradient(#000, #000) 0 0 / 41% 100% no-repeat, linear-gradient(#000 calc(100% - 90px), transparent) 100% 0 / 64% 100% no-repeat;
      mask: linear-gradient(#000, #000) 0 0 / 41% 100% no-repeat, linear-gradient(#000 calc(100% - 90px), transparent) 100% 0 / 64% 100% no-repeat;
    }
    .links { left: calc(var(--seil-x) - 23px * var(--seil-faktor)); background-image: url('/assets/fels/seil-links.png'); }
    .rechts { left: calc(var(--seil-x) - 1px * var(--seil-faktor)); background-image: url('/assets/fels/seil-rechts.png'); }

    .figur { top: 0; left: calc(var(--seil-x) + 11px * var(--seil-faktor)); width: 1px; height: 1px; overflow: visible; }

    @media (max-width: 900px) { :host(.nur-pc) { display: none; } }
  `]
})
export class SeilComponent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly links = viewChild.required<ElementRef<HTMLElement>>('links');
  private readonly rechts = viewChild.required<ElementRef<HTMLElement>>('rechts');
  private readonly figur = viewChild.required<ElementRef<SVGSVGElement>>('figur');
  private readonly umriss = viewChild.required<ElementRef<SVGPathElement>>('umriss');
  private readonly koerper = viewChild.required<ElementRef<SVGPathElement>>('koerper');
  private readonly kopf = viewChild.required<ElementRef<SVGCircleElement>>('kopf');
  private readonly gurt = viewChild.required<ElementRef<SVGPathElement>>('gurt');

  /** Sichtbarkeit je nach Seite, siehe seilAnzeige(). */
  readonly anzeige = signal(seilAnzeige(this.router.url));

  /** Aktuelle Höhe des Männchens und die Höhe, zu der es gerade klettert (Seiten-Pixel). */
  private y = 0;
  private ziel = 0;
  /** Seilanfang unter dem Umlenker und Standplatz am Footer. */
  private anfang = 0;
  private ende = 0;
  private frame = 0;

  constructor() {
    // Neue Seite: Männchen startet wieder oben, statt die ganze Strecke nachzuklettern
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed()
    ).subscribe(event => {
      this.anzeige.set(seilAnzeige(event.urlAfterRedirects));
      this.y = 0;
    });
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const app = this.host.nativeElement.parentElement;
      const beiScroll = () => this.zielSetzen();
      const beiGroesse = () => this.messen();
      window.addEventListener('scroll', beiScroll, { passive: true });
      window.addEventListener('resize', beiGroesse);
      // Seitenhöhe ändert sich durch nachgeladene Daten, Bilder und Seitenwechsel
      const beobachter = new ResizeObserver(beiGroesse);
      if (app) beobachter.observe(app);
      this.messen();

      this.destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', beiScroll);
        window.removeEventListener('resize', beiGroesse);
        beobachter.disconnect();
        cancelAnimationFrame(this.frame);
      });
    });
  }

  /** Misst Seilanfang und Footer neu und passt die Seillänge an. */
  private messen(): void {
    const stil = getComputedStyle(document.documentElement);
    const faktor = parseFloat(stil.getPropertyValue('--seil-faktor')) || 1;
    const footer = this.host.nativeElement.parentElement?.querySelector<HTMLElement>('.app-footer');
    this.anfang = OBEN + 280 * faktor;
    this.ende = Math.max(this.anfang, (footer?.offsetTop ?? document.documentElement.scrollHeight) - 27);
    this.links().nativeElement.style.height = `${this.ende + 27 - this.anfang}px`;
    this.zielSetzen();
  }

  /** Rechnet den Scrollstand in eine Höhe am Seil um und startet bei Bedarf die Bewegung. */
  private zielSetzen(): void {
    const weg = document.documentElement.scrollHeight - window.innerHeight;
    const anteil = weg > 0 ? Math.min(1, Math.max(0, window.scrollY / weg) * 1.02) : 0;
    const start = Math.min(this.anfang + 64, this.ende);
    this.ziel = start + (this.ende - start) * anteil;

    const ohneBewegung = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!this.y || ohneBewegung) {
      this.y = this.ziel;
      this.zeichnen();
    } else if (!this.frame) {
      this.frame = requestAnimationFrame(() => this.klettern());
    }
  }

  /** Ein Bild der Bewegung: nähert sich dem Ziel weich an, bis es erreicht ist. */
  private klettern(): void {
    const rest = this.ziel - this.y;
    this.y += Math.abs(rest) < 0.4 ? rest : rest * 0.13;
    this.zeichnen();
    this.frame = this.y === this.ziel ? 0 : requestAnimationFrame(() => this.klettern());
  }

  /** Zeichnet das Männchen in der Haltung, die zur aktuellen Höhe gehört. */
  private zeichnen(): void {
    const amBoden = this.y > this.ende - 3;
    const ablauf = this.y / SCHRITT;
    const a = amBoden ? 0 : griff(ablauf);
    const b = amBoden ? 0 : griff(ablauf + 0.5);
    const schwung = amBoden ? 0 : Math.sin(ablauf * 2 * Math.PI) * 1.6;

    const huefte: Punkt = [schwung, 0];
    const schulter: Punkt = [schwung * 0.6, -19];
    const linkeHand: Punkt = amBoden ? [-9, -4] : [-12, -34 + a];
    const rechteHand: Punkt = amBoden ? [9, -4] : [12, -34 + b];
    const linkerFuss: Punkt = amBoden ? [-6, 25] : [-10, 19 + b * 0.8];
    const rechterFuss: Punkt = amBoden ? [6, 25] : [10, 19 + a * 0.8];

    const glied = (von: Punkt, bis: Punkt, laenge: number, seite: 1 | -1) =>
      `M${von}L${gelenk(von, bis, laenge, seite)}L${bis}`;
    const form = `M${schulter}L${huefte}`
      + glied(schulter, linkeHand, 11.5, -1) + glied(schulter, rechteHand, 11.5, 1)
      + glied(huefte, linkerFuss, 14, 1) + glied(huefte, rechterFuss, 14, -1);

    this.umriss().nativeElement.setAttribute('d', form);
    this.koerper().nativeElement.setAttribute('d', form);
    this.kopf().nativeElement.setAttribute('cx', String(schulter[0]));
    this.kopf().nativeElement.setAttribute('cy', String(schulter[1] - 8));
    this.gurt().nativeElement.setAttribute('d', `M${huefte[0] - 3.5} -1H${huefte[0] + 3.5}`);
    this.figur().nativeElement.style.transform = `translateY(${this.y}px)`;
    this.rechts().nativeElement.style.height = `${Math.max(0, this.y - this.anfang)}px`;
  }
}
