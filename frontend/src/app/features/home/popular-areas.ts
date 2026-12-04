import { Area } from '../../../services/areas.service';

/**
 * Gebiet, das vorerst immer an erster Stelle steht (Robins Entscheidung 04.12.2026:
 * „wir nehmen daweil einfach mal Dörnbach als Nr. 1“). Leer lassen, um es abzuschalten.
 */
export const FEATURED_AREA = 'Dörnbach';

/**
 * Reihenfolge für „Beliebte Klettergebiete“ auf der Startseite:
 * 1. das hervorgehobene Gebiet (FEATURED_AREA)
 * 2. wer gerade dort ist (laufende Sessions)
 * 3. wer heute hinwill
 * 4. Aktivität insgesamt: eingetragene Begehungen + frühere Session-Teilnehmer
 * 5. Name
 */
export function popularAreas(areas: Area[], limit = 3, featured = FEATURED_AREA): Area[] {
  const isFeatured = (a: Area) => !!featured && a.name.toLowerCase().includes(featured.toLowerCase());
  const activity = (a: Area) => (a.ascentCount ?? 0) + (a.pastVisitors ?? 0);
  return [...areas]
    .sort((a, b) =>
      Number(isFeatured(b)) - Number(isFeatured(a))
      || (b.nowVisitors ?? 0) - (a.nowVisitors ?? 0)
      || (b.todayVisitors ?? 0) - (a.todayVisitors ?? 0)
      || activity(b) - activity(a)
      || a.name.localeCompare(b.name))
    .slice(0, limit);
}
