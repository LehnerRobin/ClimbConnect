import { HEIC_HINT, JPEG_QUALITY, MAX_IMAGE_SIDE, isHeic, prepareImageForUpload, targetSize, uploadErrorMessage } from './image-prepare';

/** Erzeugt ein einfarbiges Testbild in der gewünschten Größe und im gewünschten Format. */
async function makeImage(width: number, height: number, type = 'image/png', name = 'test.png'): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4a7';
  ctx.fillRect(0, 0, width, height);
  const blob = await new Promise<Blob>(resolve => canvas.toBlob(b => resolve(b!), type, JPEG_QUALITY));
  return new File([blob], name, { type });
}

/**
 * Baut in ein JPEG einen EXIF-Block (APP1) mit „GPS"-Text ein – so wie ein Handy es tut.
 * Damit lässt sich prüfen, dass der Block nach dem Vorbereiten weg ist.
 */
async function withExif(jpeg: File): Promise<File> {
  const bytes = new Uint8Array(await jpeg.arrayBuffer());
  const payload = new TextEncoder().encode('Exif\0\0GPSLatitude 48.2995 GPSLongitude 14.2844');
  const length = payload.length + 2;
  const segment = new Uint8Array([0xFF, 0xE1, length >> 8, length & 0xFF, ...payload]);
  // Nach dem Dateianfang (FF D8) einfügen
  const result = new Uint8Array([...bytes.slice(0, 2), ...segment, ...bytes.slice(2)]);
  return new File([result], 'handy.jpg', { type: 'image/jpeg' });
}

/** Sucht einen Text in den Bytes einer Datei. */
async function containsText(file: Blob, text: string): Promise<boolean> {
  const content = new TextDecoder('latin1').decode(await file.arrayBuffer());
  return content.includes(text);
}

describe('image-prepare', () => {

  describe('targetSize', () => {
    it('verkleinert Querformat auf die maximale Breite', () => {
      expect(targetSize(4000, 3000)).toEqual({ width: 2000, height: 1500 });
    });

    it('verkleinert Hochformat auf die maximale Höhe', () => {
      expect(targetSize(3000, 4000)).toEqual({ width: 1500, height: 2000 });
    });

    it('vergrößert kleine Bilder nicht', () => {
      expect(targetSize(800, 600)).toEqual({ width: 800, height: 600 });
      expect(targetSize(MAX_IMAGE_SIDE, 10)).toEqual({ width: MAX_IMAGE_SIDE, height: 10 });
    });

    it('wird bei extremen Seitenverhältnissen nie 0 Pixel', () => {
      expect(targetSize(10000, 1).height).toBe(1);
    });
  });

  describe('prepareImageForUpload', () => {
    it('verkleinert ein großes Bild und speichert es als JPEG', async () => {
      const result = await prepareImageForUpload(await makeImage(3000, 2000));

      expect(result.type).toBe('image/jpeg');
      expect(result.name).toBe('test.jpg');
      const bitmap = await createImageBitmap(result);
      expect(bitmap.width).toBe(2000);
      expect(bitmap.height).toBe(1333);
      bitmap.close();
    });

    it('lässt die Größe kleiner Bilder unverändert', async () => {
      const result = await prepareImageForUpload(await makeImage(640, 480));

      const bitmap = await createImageBitmap(result);
      expect(bitmap.width).toBe(640);
      expect(bitmap.height).toBe(480);
      bitmap.close();
    });

    it('entfernt EXIF- und GPS-Daten', async () => {
      const original = await withExif(await makeImage(400, 300, 'image/jpeg', 'x.jpg'));
      expect(await containsText(original, 'GPSLatitude')).toBeTrue();   // Testdaten stimmen

      const result = await prepareImageForUpload(original);

      expect(await containsText(result, 'Exif')).toBeFalse();
      expect(await containsText(result, 'GPSLatitude')).toBeFalse();
    });

    it('gibt Dateien, die kein Bild sind, unverändert zurück', async () => {
      const text = new File(['kein Bild'], 'notiz.txt', { type: 'text/plain' });

      const result = await prepareImageForUpload(text);

      expect(result).toBe(text);
    });

    it('erklärt iPhone-Fotos im HEIC-Format, die der Browser nicht lesen kann', async () => {
      // Kein echtes HEIC nötig: Chrome im Test kann die Bytes ohnehin nicht dekodieren
      const heic = new File(['ftypheic'], 'IMG_0420.HEIC', { type: '' });

      await expectAsync(prepareImageForUpload(heic)).toBeRejectedWithError(HEIC_HINT);
    });
  });

  describe('HEIC', () => {
    it('erkennt HEIC an Typ oder Endung', () => {
      expect(isHeic(new File([''], 'a.heic', { type: '' }))).toBeTrue();
      expect(isHeic(new File([''], 'a.jpg', { type: 'image/heif' }))).toBeTrue();
      expect(isHeic(new File([''], 'a.jpg', { type: 'image/jpeg' }))).toBeFalse();
    });

    it('zeigt den Hinweis nur für HEIC, sonst die normale Meldung', () => {
      expect(uploadErrorMessage(new Error(HEIC_HINT), 'Fehler')).toBe(HEIC_HINT);
      expect(uploadErrorMessage({ status: 500 }, 'Fehler')).toBe('Fehler');
    });
  });
});
