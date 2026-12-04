import { Injectable, computed, signal } from '@angular/core';

/** Header, den der Service Worker an Antworten aus dem Speicher hängt (siehe public/sw.js). */
export const OFFLINE_HEADER = 'X-CC-Offline';

/**
 * Offline-Zustand der App (#358): Ist das Gerät offline, oder kamen Daten gerade aus dem
 * Speicher des Service Workers? Dann zeigt das Banner einen Hinweis.
 */
@Injectable({ providedIn: 'root' })
export class OfflineService {
  /** Gerät meldet keine Verbindung. */
  readonly deviceOffline = signal(typeof navigator !== 'undefined' && navigator.onLine === false);
  /** Die zuletzt angezeigten Daten stammen aus dem Speicher (Server nicht erreichbar). */
  readonly servedFromCache = signal(false);

  /** Hinweis anzeigen? */
  readonly showBanner = computed(() => this.deviceOffline() || this.servedFromCache());

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('online', () => { this.deviceOffline.set(false); this.servedFromCache.set(false); });
    window.addEventListener('offline', () => this.deviceOffline.set(true));
  }

  /** Von der Antwort eines API-Aufrufs: gespeichert oder frisch? */
  noteResponse(fromCache: boolean): void {
    this.servedFromCache.set(fromCache);
  }
}

/**
 * Service Worker anmelden – nur im fertigen Build. Beim Entwickeln (ng serve) wird ein früher
 * angemeldeter Service Worker wieder abgemeldet, sonst liefert er alte Dateien aus.
 */
export function registerServiceWorker(enabled: boolean): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!enabled) {
    navigator.serviceWorker.getRegistrations()
      .then(regs => regs.forEach(r => r.unregister()))
      .then(() => clearOfflineData())
      .catch(() => undefined);
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.warn('Service Worker nicht aktiv:', err));
  });
}

/** Alle gespeicherten Offline-Daten löschen (beim Abmelden – geteilte Geräte). */
export function clearOfflineData(): void {
  if (typeof caches === 'undefined') return;
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('cc-')).map(k => caches.delete(k))))
    .catch(() => undefined);
}
