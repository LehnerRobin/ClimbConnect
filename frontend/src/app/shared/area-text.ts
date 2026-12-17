import { Pipe, PipeTransform } from '@angular/core';

/** Beschreibung eines Gebiets, aufgeteilt in den eigentlichen Text und die Quellenangabe (#606). */
export interface AreaText {
  /** Beschreibung ohne die Notiz am Ende. */
  text: string;
  /** Quelle(n), z. B. „bergsteigen.com, theCrag“ – oder null, wenn keine angegeben ist. */
  source: string | null;
  /** Stand der Infos, z. B. „12/2026“ – oder null. */
  asOf: string | null;
}

/**
 * Notiz am Ende der Gebietstexte aus dem Import: „Infos nach X (Stand Y), Routen folgen.“
 * „Routen folgen“ ist optional, ebenso der Schlusspunkt.
 */
const SOURCE_NOTE = /\s*Infos nach (.+?) \(Stand ([^)]*)\)(?:,\s*Routen folgen)?\.?\s*$/;

/**
 * Trennt die Notiz „Infos nach … (Stand …), Routen folgen.“ vom Beschreibungstext (#606).
 * Die Daten bleiben unverändert – nur die Anzeige wird aufgeräumt. Texte ohne diese Notiz
 * kommen unverändert zurück.
 */
export function splitAreaText(description: string | null | undefined): AreaText {
  const raw = (description ?? '').trim();
  const match = SOURCE_NOTE.exec(raw);
  if (!match) return { text: raw, source: null, asOf: null };
  return { text: raw.slice(0, match.index).trim(), source: match[1].trim(), asOf: match[2].trim() };
}

/**
 * Pipe für Templates: `{{ area.description | areaText }}` liefert nur den bereinigten Text,
 * `(area.description | areaText:'source')` die Quelle. Rein (pure) – wird nur neu berechnet,
 * wenn sich die Beschreibung ändert.
 */
@Pipe({ name: 'areaText', standalone: true })
export class AreaTextPipe implements PipeTransform {
  transform(description: string | null | undefined, part: 'text' | 'source' = 'text'): string {
    const split = splitAreaText(description);
    if (part === 'source') {
      if (!split.source) return '';
      return split.asOf ? `Quelle: ${split.source} · Stand ${split.asOf}` : `Quelle: ${split.source}`;
    }
    return split.text;
  }
}
