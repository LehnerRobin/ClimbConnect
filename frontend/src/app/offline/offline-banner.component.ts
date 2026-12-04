import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OfflineService } from './offline.service';

/** Hinweis unten am Bildschirm, wenn man offline ist bzw. gespeicherte Daten sieht (#358). */
@Component({
  selector: 'app-offline-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (offline.showBanner()) {
      <div class="offline" role="status">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 4.2-2.6M9.5 5.2A15 15 0 0 1 22 8.8M5 12.6a10 10 0 0 1 3.4-2M13.6 10a10 10 0 0 1 5.4 2.6M8.5 16.4a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/></svg>
        <span><strong>Offline</strong> – du siehst den zuletzt gespeicherten Stand. Eintragen und Beitreten geht erst wieder mit Empfang.</span>
      </div>
    }
  `,
  styles: [`
    .offline {
      position: fixed; left: 50%; transform: translateX(-50%);
      bottom: calc(16px + env(safe-area-inset-bottom)); z-index: 1200;
      display: flex; align-items: center; gap: 10px;
      width: min(560px, calc(100% - 24px)); padding: 10px 14px; box-sizing: border-box;
      border-radius: 14px; background: #17150F; color: #F6F2EA;
      box-shadow: 0 12px 28px rgba(23, 21, 15, 0.35); font-size: 14px; line-height: 1.35;
    }
    .offline svg { width: 22px; height: 22px; flex: none; fill: none; stroke: #E9A04B; stroke-width: 2; stroke-linecap: round; }
    /* Handy: über der Menüleiste unten */
    @media (max-width: 880px) { .offline { bottom: calc(80px + env(safe-area-inset-bottom)); } }
  `]
})
export class OfflineBannerComponent {
  readonly offline = inject(OfflineService);
}
