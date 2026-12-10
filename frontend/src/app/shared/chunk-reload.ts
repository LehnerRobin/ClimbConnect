import { inject } from '@angular/core';
import { NavigationError } from '@angular/router';
import { NotificationService } from '../../services/notification.service';

/** Schlüssel in sessionStorage: wann zuletzt wegen einer fehlenden Datei neu geladen wurde. */
export const CHUNK_RELOAD_KEY = 'cc-chunk-reload';

/** Innerhalb dieser Zeit wird nicht noch einmal neu geladen – verhindert eine Endlosschleife. */
const RELOAD_SPERRE_MS = 30_000;

/**
 * Ist das ein Fehler beim Nachladen einer Seite (Lazy Loading)? Typisch nach einem Update:
 * Der offene Tab kennt noch die alten Dateinamen, die es auf dem Server nicht mehr gibt (#441).
 */
export function isChunkLoadError(error: unknown): boolean {
  const text = String((error as { message?: string })?.message ?? error ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk .* failed/i
    .test(text);
}

/**
 * Entscheidet, ob neu geladen werden soll: nur wenn online (offline hilft ein Neuladen nicht)
 * und nicht schon in den letzten 30 Sekunden neu geladen wurde.
 */
export function shouldReload(now: number, online: boolean, storage: Pick<Storage, 'getItem'>): boolean {
  if (!online) return false;
  const last = Number(storage.getItem(CHUNK_RELOAD_KEY) ?? 0);
  return now - last > RELOAD_SPERRE_MS;
}

/**
 * Fehlerbehandlung für den Router (#441): Fehlt nach einem Update eine Datei, wird die Ziel-Adresse
 * einmal komplett neu geladen – dann holt der Browser die neue Version. Klappt auch das nicht,
 * erscheint eine Meldung statt „es passiert einfach nichts“.
 */
export function handleNavigationError(event: NavigationError): void {
  if (!isChunkLoadError(event.error)) return;

  if (shouldReload(Date.now(), navigator.onLine, sessionStorage)) {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
    location.assign(event.url);
    return;
  }
  inject(NotificationService).showError(navigator.onLine
    ? 'Diese Seite konnte nicht geladen werden. Bitte lade die Seite neu (Strg + F5).'
    : 'Du bist offline – diese Seite ist ohne Internet nicht verfügbar.');
}
