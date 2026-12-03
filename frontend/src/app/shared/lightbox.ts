import { Component, Directive, ElementRef, HostListener, Injectable, effect, inject, signal, viewChild } from '@angular/core';

/** Ein Foto, das groß angezeigt wird (#251). */
export interface LightboxPhoto {
  src: string;
  alt: string;
}

/**
 * Merkt sich, welches Foto gerade groß offen ist. Eine Stelle für die ganze App, damit es
 * immer nur ein Overlay gibt und jede Komponente ein Foto öffnen kann.
 */
@Injectable({ providedIn: 'root' })
export class LightboxService {
  /** Aktuell geöffnetes Foto oder null. */
  readonly photo = signal<LightboxPhoto | null>(null);
  /** Element, das vor dem Öffnen den Fokus hatte – bekommt ihn beim Schließen zurück. */
  private returnFocus: HTMLElement | null = null;

  /** Öffnet ein Foto groß. */
  open(src: string, alt = 'Foto', opener?: HTMLElement): void {
    if (!src) return;
    this.returnFocus = opener ?? (document.activeElement as HTMLElement | null);
    this.photo.set({ src, alt });
  }

  /** Schließt das Overlay und gibt den Fokus zurück. */
  close(): void {
    if (!this.photo()) return;
    this.photo.set(null);
    this.returnFocus?.focus?.();
    this.returnFocus = null;
  }
}

/**
 * Macht ein Bild anklickbar: `<img appZoomable [src]="…">` öffnet es groß im aktuellen Fenster.
 * Auch per Tastatur (Enter/Leertaste) bedienbar, weil das Bild dafür fokussierbar wird.
 */
@Directive({
  selector: 'img[appZoomable]',
  standalone: true,
  host: {
    class: 'cc-zoomable',
    role: 'button',
    tabindex: '0',
    '[attr.aria-label]': '"Foto vergrößern: " + (el.nativeElement.alt || "Foto")',
    style: 'cursor: zoom-in'
  }
})
export class ZoomableDirective {
  protected el = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private lightbox = inject(LightboxService);

  @HostListener('click')
  @HostListener('keydown.enter')
  @HostListener('keydown.space', ['$event'])
  open(event?: Event): void {
    event?.preventDefault();
    const img = this.el.nativeElement;
    this.lightbox.open(img.currentSrc || img.src, img.alt || 'Foto', img);
  }
}

/**
 * Das Overlay selbst – einmal in app.html eingebunden. Schließen mit „×“, Klick auf den
 * Hintergrund oder Escape. Das Bild passt sich dem Bildschirm an (auch am Handy).
 */
@Component({
  selector: 'app-lightbox',
  standalone: true,
  template: `
    @if (lightbox.photo(); as p) {
      <div class="backdrop" role="dialog" aria-modal="true" [attr.aria-label]="p.alt"
           (click)="lightbox.close()">
        <button #closeBtn type="button" class="close" aria-label="Schließen"
                (click)="lightbox.close(); $event.stopPropagation()">×</button>
        <img [src]="p.src" [alt]="p.alt" (click)="$event.stopPropagation()">
      </div>
    }
  `,
  styles: [`
    .backdrop {
      position: fixed; inset: 0; z-index: 2000;
      display: flex; align-items: center; justify-content: center;
      padding: 48px 12px 12px;
      background: rgba(20, 16, 12, 0.88);
      cursor: zoom-out;
    }
    img {
      max-width: 100%; max-height: 100%;
      object-fit: contain;
      border-radius: 8px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      cursor: default;
    }
    .close {
      position: absolute; top: 8px; right: 12px;
      width: 40px; height: 40px;
      border: 0; border-radius: 50%;
      background: rgba(255, 255, 255, 0.15); color: #fff;
      font-size: 28px; line-height: 1; cursor: pointer;
    }
    .close:hover, .close:focus-visible { background: rgba(255, 255, 255, 0.3); }
  `]
})
export class LightboxComponent {
  protected lightbox = inject(LightboxService);
  private closeBtn = viewChild<ElementRef<HTMLButtonElement>>('closeBtn');

  constructor() {
    // Beim Öffnen den Fokus auf „×“ setzen, damit Tastatur und Screenreader im Overlay sind
    effect(() => this.closeBtn()?.nativeElement.focus());
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.lightbox.close();
  }
}
