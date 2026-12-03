/**
 * Bilder vor dem Upload vorbereiten (#235).
 *
 * Das Bild wird im Browser auf ein Canvas neu gezeichnet und als JPEG gespeichert.
 * Dabei passieren zwei Dinge auf einmal:
 * - Alle Metadaten (EXIF) fallen weg – auch die GPS-Koordinaten, die Handys in Fotos
 *   speichern. So verrät ein hochgeladenes Foto nicht, wo es aufgenommen wurde.
 * - Große Handyfotos werden verkleinert (lange Seite höchstens {@link MAX_IMAGE_SIDE} px).
 *   Das hält Uploads unter der 5-MB-Grenze des Backends und lädt am Handy schneller.
 *
 * Keine zusätzliche Bibliothek nötig – Canvas und createImageBitmap kann jeder Browser.
 */

/** Längste Seite nach dem Verkleinern. 2000 px reichen auch für Wandfotos (Topos, #306). */
export const MAX_IMAGE_SIDE = 2000;

/** JPEG-Qualität (0–1). 0,85 ist optisch nicht vom Original unterscheidbar. */
export const JPEG_QUALITY = 0.85;

/**
 * Größte Datei, die man auswählen darf. Sie wird vor dem Upload ohnehin verkleinert,
 * daher deutlich mehr als die 5 MB des Backends – aktuelle Handyfotos haben 4–15 MB.
 */
export const MAX_INPUT_BYTES = 30 * 1024 * 1024;

/**
 * Berechnet die neue Bildgröße: lange Seite höchstens maxSide, Seitenverhältnis bleibt.
 * Kleinere Bilder werden nie vergrößert.
 */
export function targetSize(width: number, height: number, maxSide = MAX_IMAGE_SIDE): { width: number; height: number } {
  const longSide = Math.max(width, height);
  if (longSide <= maxSide) return { width, height };
  const factor = maxSide / longSide;
  return {
    width:  Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor))
  };
}

/**
 * Zeichnet das Bild neu (ohne Metadaten), verkleinert es bei Bedarf und gibt es als JPEG
 * zurück. Kann der Browser die Datei nicht lesen, kommt die Originaldatei zurück – das
 * Backend prüft den Dateiinhalt ohnehin und lehnt ungültige Dateien ab.
 */
/** Hinweis, wenn ein iPhone-Foto im HEIC-Format nicht gelesen werden kann. */
export const HEIC_HINT =
  'Dieses iPhone-Foto ist im HEIC-Format, das dieser Browser nicht lesen kann. Lade es direkt am ' +
  'iPhone hoch oder stell am iPhone unter Einstellungen → Kamera → Formate auf „Maximale Kompatibilität“.';

/** Erkennt HEIC/HEIF (Standardformat der iPhone-Kamera) an Dateityp oder Endung. */
export function isHeic(file: File): boolean {
  return /^image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

/** Fehlermeldung für einen gescheiterten Foto-Upload: der HEIC-Hinweis oder die übergebene Meldung. */
export function uploadErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message === HEIC_HINT ? HEIC_HINT : fallback;
}

export async function prepareImageForUpload(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    // createImageBitmap berücksichtigt die Drehung aus den EXIF-Daten (Hoch-/Querformat),
    // bevor sie beim Neuzeichnen verloren gehen – sonst lägen Handyfotos seitlich.
    bitmap = await createImageBitmap(file);
  } catch {
    // iPhone-Format HEIC: Safari kann es lesen, Chrome unter Windows nicht – und das Backend
    // nimmt es ohnehin nicht an. Lieber gleich verständlich erklären als „Upload fehlgeschlagen“.
    if (isHeic(file)) throw new Error(HEIC_HINT);
    return file;
  }

  try {
    const size = targetSize(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    // JPEG kennt keine Transparenz – durchsichtige PNG-Stellen werden weiß statt schwarz.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);

    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]*$/, '') || 'foto';
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  } finally {
    // Speicher des dekodierten Bildes sofort freigeben (Handyfotos brauchen dekodiert ~50 MB).
    bitmap.close();
  }
}
