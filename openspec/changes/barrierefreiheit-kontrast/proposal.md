# Proposal

## Why

Einige Texte der App sind schlecht lesbar, besonders im Freien bei Sonne oder für Menschen mit schwächeren Augen (Issue #505). Messung im Browser am 14.12.2026 (Startseite, Gebiete, Gebietsseite „Steinbruch Dörnbach“, Sessions):

- **Alle Links** sind orange (`a { color: var(--amber-500) }` in `styles.css`, #C3791F), z. B. „Melde dich an“, „Open-Meteo“. Kontrast auf hellem Grund nur **2,9–3,4 : 1**; WCAG AA verlangt **4,5 : 1** für normalen Text.
- **Zu kleine Schrift:** Der Wetter-Kasten der Gebietsseite schrumpft bis **10,5 px** (Tag, Temperatur, Regen – 28 Texte) und hat Zusatztexte mit **8,8 px**; die Wochentage im Monatskalender sind **11,5 px**. Das widerspricht auch der bestehenden Spec `design-system` (Fließtext am Handy mind. 14 px).

## What Changes

- Neue Design-Farbe **nur für Text auf hellem Grund**: dunkleres Orange auf Basis des vorhandenen `--amber-700` (#804B16, ca. 7 : 1). Die globale Link-Farbe nutzt sie.
- **Knöpfe, Flächen, Rahmen und Kartenmarker behalten das helle Orange** – das Erscheinungsbild ändert sich kaum, nur Links werden etwas dunkler.
- **Mindestgröße 12 px für jeden Text**: Wetter-Kasten (Tag, Temperatur, Regen, Zusatztexte) und Wochentage im Monatskalender werden angehoben; die Temperatur bleibt der auffälligste Wert.
- **Lighthouse-Wert „Barrierefreiheit“** vorher/nachher im Umsetzungs-PR.

**Nicht Teil dieser Änderung:**
- Keine neue Schrift, keine neue Farbpalette, keine Änderung der Überschriften-Skala
- Weiße Zahlen auf den orangen Markern im Gebiets-Explorer (3,46 : 1) – die Datei hängt an PR #512; wird nachgezogen, sobald #512 gemergt ist (eigener kleiner Fix)
- Footer-Einträge „bald“ (10,5 px) – entfallen mit Issue #501
- Helle Schrift auf Fotos (Kopfbereiche) – dort liegt ein dunkler Verlauf darunter; nicht Teil dieser Messung
- Kein Dunkel-Modus (Issue #508)

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `design-system`: neue Anforderungen für Mindestkontrast von Text und Mindestschriftgröße 12 px

## Impact

- Frontend: `styles.css` (neue Text-Farbe, Link-Farbe), `shared/area-weather.component.ts` (Schriftgrößen), `features/appointments/month-calendar.component.css` (Wochentage), ggf. einzelne Komponenten mit orangem Text; ein Test für den Link-Kontrast
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Berührt dieselben globalen Styles wie `design-aufraeumen` (#455, `design.css`), aber andere Regeln (Link-Farbe in `styles.css` statt Eyebrows)
- Issue: #505
