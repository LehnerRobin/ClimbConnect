import { CHUNK_RELOAD_KEY, isChunkLoadError, shouldReload } from './chunk-reload';

/** Neue Version nach einem Update automatisch laden (#441). */
describe('chunk-reload', () => {
  const storage = (value: string | null) => ({ getItem: (key: string) => key === CHUNK_RELOAD_KEY ? value : null });

  it('erkennt fehlende Seiten-Dateien (Chrome, Firefox, Safari)', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/chunk-ABC.js'))).toBeTrue();
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBeTrue();
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBeTrue();
  });

  it('andere Fehler lösen kein Neuladen aus', () => {
    expect(isChunkLoadError(new Error('Cannot match any routes'))).toBeFalse();
    expect(isChunkLoadError(undefined)).toBeFalse();
  });

  it('lädt neu, wenn online und noch nicht kürzlich neu geladen', () => {
    expect(shouldReload(100_000, true, storage(null))).toBeTrue();
    expect(shouldReload(100_000, true, storage('50000'))).toBeTrue();
  });

  it('kein zweites Neuladen innerhalb von 30 Sekunden (keine Endlosschleife)', () => {
    expect(shouldReload(100_000, true, storage('90000'))).toBeFalse();
  });

  it('offline wird nicht neu geladen', () => {
    expect(shouldReload(100_000, false, storage(null))).toBeFalse();
  });
});
