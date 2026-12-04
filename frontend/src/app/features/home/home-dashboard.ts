import { Appointment } from '../../../services/areas.service';
import { ProjectRoute } from '../../../services/user.service';
import { DailyWeather, RainRisk, rainRisk } from '../../../services/weather.service';

/**
 * Reine Hilfsfunktionen für „Dein Überblick“ auf der Startseite (#379).
 * Ohne Angular, damit sie einfach testbar sind.
 */

/** Tages-Schlüssel yyyy-MM-dd eines lokalen Datums. */
function key(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Die Tage des nächsten Wochenendes als yyyy-MM-dd: Samstag und Sonntag.
 * Ist heute Samstag → heute und morgen; ist heute Sonntag → nur heute.
 */
export function weekendDays(today: Date = new Date()): string[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dow = start.getDay(); // 0 = So, 6 = Sa
  if (dow === 0) return [key(start)];
  const sat = new Date(start);
  sat.setDate(start.getDate() + (6 - dow));
  const sun = new Date(sat);
  sun.setDate(sat.getDate() + 1);
  return [key(sat), key(sun)];
}

/** Nächste eigene Session, die noch nicht vorbei ist (Liste kommt vom Backend schon gefiltert). */
export function nextOwnSession(mine: Appointment[], now: Date = new Date()): Appointment | null {
  return [...mine]
    .filter(a => !!a.date && new Date(a.date).getTime() >= now.getTime() - 3 * 3_600_000) // läuft evtl. gerade
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))[0] ?? null;
}

/** Wetter eines bestimmten Tages aus der 7-Tage-Vorhersage, sonst null (z. B. zu weit weg). */
export function weatherForDay(days: DailyWeather[] | undefined, dayKeyValue: string): DailyWeather | null {
  return days?.find(d => d.date === dayKeyValue) ?? null;
}

/** Ein Gebiet mit seinem Wochenend-Wetter. */
export interface WeekendArea {
  areaId: number;
  areaName: string;
  /** Wetter pro Wochenendtag (nur Tage, für die es eine Vorhersage gibt). */
  days: DailyWeather[];
  /** Favorit oder Gebiet mit eigenen Projekten – wird bei Gleichstand vorgereiht. */
  personal: boolean;
}

/** Wie viele Wochenendtage sind trocken? */
export function dryCount(area: WeekendArea): number {
  return area.days.filter(d => rainRisk(d) === 'dry').length;
}

/** Schlechtestes Regenrisiko der Wochenendtage – für die Farbe der Karte. */
export function worstRisk(days: DailyWeather[]): RainRisk {
  const order: RainRisk[] = ['dry', 'maybe', 'rain'];
  return days.map(rainRisk).reduce<RainRisk>((w, r) => (order.indexOf(r) > order.indexOf(w) ? r : w), 'dry');
}

/**
 * „Trocken am Wochenende“: nur Gebiete mit mindestens einem trockenen Tag,
 * die trockensten zuerst, bei Gleichstand eigene (Favoriten/Projekte) vor anderen.
 */
export function dryWeekendAreas(areas: WeekendArea[], limit = 4): WeekendArea[] {
  return areas
    .filter(a => dryCount(a) > 0)
    .sort((a, b) => dryCount(b) - dryCount(a) || Number(b.personal) - Number(a.personal) || a.areaName.localeCompare(b.areaName))
    .slice(0, limit);
}

/**
 * Welche Gebiete prüfen wir aufs Wetter? Favoriten und Gebiete mit eigenen Projekten zuerst,
 * dann beliebte Gebiete zum Auffüllen – ohne doppelte, höchstens `limit` (spart Wetter-Anfragen).
 */
export function weekendCandidates(personalIds: number[], popularIds: number[], limit = 6): { id: number; personal: boolean }[] {
  const seen = new Set<number>();
  const out: { id: number; personal: boolean }[] = [];
  for (const [ids, personal] of [[personalIds, true], [popularIds, false]] as const) {
    for (const id of ids) {
      if (out.length >= limit) return out;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, personal });
    }
  }
  return out;
}

/**
 * Offene Sessions in Gebieten, in denen man eigene offene Projekte hat (Robins Wunsch):
 * man ist noch nicht dabei und sie sind nicht voll. Zuerst die, denen noch Leute zum
 * Stattfinden fehlen, dann nach Datum.
 */
export function sessionsForProjects(upcoming: Appointment[], projects: ProjectRoute[], myUserId: number | null, limit = 3): Appointment[] {
  const areaIds = new Set(projects.map(p => p.areaId));
  const missing = (a: Appointment) => Math.max(0, (a.minParticipants ?? 0) - (a.participantCount ?? 0));
  return upcoming
    .filter(a => a.areaId != null && areaIds.has(a.areaId))
    .filter(a => !a.isSubscribed && !a.isCreator && (myUserId == null || a.createdByUserId !== myUserId))
    .filter(a => a.maxParticipants == null || (a.participantCount ?? 0) < a.maxParticipants)
    .sort((a, b) => Number(missing(b) > 0) - Number(missing(a) > 0) || (a.date ?? '').localeCompare(b.date ?? ''))
    .slice(0, limit);
}
