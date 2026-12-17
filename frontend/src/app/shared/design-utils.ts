/**
 * Kleine Hilfsfunktionen für das neue Design, die mehrere Seiten brauchen.
 */

/** Neutrale Felsstruktur für Gebiete ohne eigenes Foto – statt Fotos von ganz anderen Bergen. */
export const AREA_PLACEHOLDER_PHOTO = '/assets/fels/foto-folgt.jpg';

/**
 * Fotos für Gebiete, die im Admin-Bereich noch kein Bild haben (Namensteil → Foto).
 * Sobald dort eines hochgeladen ist, gewinnt das hochgeladene.
 */
const AREA_PHOTOS: readonly (readonly [string, string])[] = [
  ['dörnbach', '/assets/home/gebiet-fels-wald.jpg'],
  ['adlerhorst', '/assets/fels/gebiet-adlerhorst.jpg'],
  ['kampermauer', '/assets/fels/gebiet-kampermauer.jpg'],
  ['burgfels', '/assets/fels/gebiet-burgfels.jpg'],
  ['adlerspitz', '/assets/home/gebiet-schlucht.jpg']
];

/** Was areaImage() und hasAreaPhoto() von einem Gebiet wissen müssen. */
interface AreaWithImage {
  name?: string | null;
  imageUrl?: string | null;
}

/** Hochgeladenes Bild oder das mitgelieferte Foto des Gebiets; null, wenn es keines gibt. */
function areaPhoto(area: AreaWithImage): string | null {
  if (area.imageUrl) return area.imageUrl;
  const name = (area.name ?? '').toLowerCase();
  return AREA_PHOTOS.find(([part]) => name.includes(part))?.[1] ?? null;
}

/** true, wenn es ein echtes Foto gibt – sonst zeigen die Karten „Foto folgt“. */
export function hasAreaPhoto(area: AreaWithImage): boolean {
  return areaPhoto(area) !== null;
}

/** Foto des Gebiets oder – wenn es keins hat – die neutrale Felsstruktur. */
export function areaImage(area: AreaWithImage): string {
  return areaPhoto(area) ?? AREA_PLACEHOLDER_PHOTO;
}

/**
 * Fehler-Handler für <img (error)="…">: Lädt das Gebietsbild nicht, wird die Felsstruktur gezeigt.
 * Das data-Attribut merkt sich, dass schon ersetzt wurde. Sonst würde sich der Handler endlos
 * selbst aufrufen, falls auch das Ersatzfoto nicht lädt. (img.onerror = null hilft hier nicht,
 * weil Angular den Handler per addEventListener anhängt.)
 */
export function showAreaFallbackPhoto(event: Event): void {
  const img = event.target as HTMLImageElement;
  if (img.dataset['fallback']) return;
  img.dataset['fallback'] = 'true';
  img.src = AREA_PLACEHOLDER_PHOTO;
}

/**
 * Liefert die CSS-Klasse für den farbigen Grad-Kreis (cc-grade-4 … cc-grade-8).
 * Funktioniert für alle drei Skalen, die der User einstellen kann:
 * Französisch (6a+), Amerikanisch (5.10b) und UIAA (VI+).
 */
export function gradeClass(grade: string | null | undefined): string {
  const value = (grade ?? '').trim().toUpperCase();
  if (!value) {
    return 'cc-grade-5';
  }

  // Amerikanisch: 5.9, 5.10a, 5.12c …
  const yds = /^5\.(\d+)/.exec(value);
  if (yds) {
    const n = parseInt(yds[1], 10);
    const level = n <= 7 ? 4 : n <= 9 ? 5 : n === 10 ? 6 : n <= 12 ? 7 : 8;
    return `cc-grade-${level}`;
  }

  // Französisch: 4c, 6a+, 7b …
  const french = /^(\d)/.exec(value);
  if (french) {
    const level = Math.min(8, Math.max(4, parseInt(french[1], 10)));
    return `cc-grade-${level}`;
  }

  // UIAA: römische Zahl, z. B. V+, VII-, VIII
  const roman = /^(IX|X|VIII|VII|VI|V|IV|III|II|I)/.exec(value);
  if (roman) {
    const uiaa: Record<string, number> = { I: 4, II: 4, III: 4, IV: 4, V: 5, VI: 5, VII: 6, VIII: 7, IX: 8, X: 8 };
    return `cc-grade-${uiaa[roman[1]]}`;
  }

  return 'cc-grade-6';
}

/** CSS-Klasse für die Status-Plakette einer Begehung (Rotpunkt, Flash, Onsight, Projekt). */
export function ascentStatusClass(status: string | null | undefined): string {
  const value = (status ?? '').toLowerCase();
  if (value.includes('rotpunkt') || value.includes('redpoint')) return 'cc-status cc-status-rotpunkt';
  if (value.includes('flash')) return 'cc-status cc-status-flash';
  if (value.includes('onsight')) return 'cc-status cc-status-onsight';
  return 'cc-status cc-status-projekt';
}

/** Typische Wortteile in Gebietsnamen, vor denen ein langes Wort getrennt werden darf (#603). */
const NAME_PARTS = ['kletter', 'garten', 'wand', 'mauer', 'platten', 'stein', 'kogel', 'berg', 'fels', 'turm', 'bruch', 'graben', 'spitz', 'kopf'];

/**
 * Setzt in langen Wörtern (ab 14 Buchstaben) unsichtbare Trennstellen (weiches Trennzeichen U+00AD)
 * vor typischen Wortteilen, z. B. „Alpenvereins·kletter·garten“. Der Browser zeigt dort nur dann
 * einen Strich, wenn er umbrechen muss – sonst bleibt der Name unverändert.
 *
 * Warum nicht nur CSS `hyphens: auto`? Die automatische Silbentrennung braucht ein Wörterbuch im
 * Browser, das nicht jeder Browser hat; ohne brach „Alpenvereinsklettergarten“ als „…klettergart-en“ um.
 */
export function softHyphenate(name: string | null | undefined): string {
  if (!name) return '';
  return name.split(' ').map(word => {
    if (word.length < 14) return word;
    let result = word;
    for (const part of NAME_PARTS) {
      // Nur mitten im Wort (nicht am Anfang) und nur, wenn danach noch etwas kommt oder es das Wortende ist
      const lower = result.toLowerCase();
      let index = lower.indexOf(part, 3);
      while (index > 0) {
        if (result[index - 1] !== '­') {
          result = result.slice(0, index) + '­' + result.slice(index);
        }
        index = result.toLowerCase().indexOf(part, index + part.length + 1);
      }
    }
    return result;
  }).join(' ');
}
