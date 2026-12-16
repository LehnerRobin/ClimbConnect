# Design

## Context

- Farben liegen in zwei globalen Dateien: `styles.css` (`--amber-500: #C3791F`, `--amber-600: #A6611A`, `--amber-700: #804B16`, Link-Regel `a { color: var(--amber-500) }`) und `design.css` (`--cc-accent: #E9A04B` für Knöpfe, `--cc-rust: #A8431B` für Hervorhebungen).
- Gemessene Kontraste auf #FFFDF8 / #F6F2EA / #F1ECE1: #C3791F 3,40 / 3,10 / 2,93; #A6611A 4,75 / 4,33 / 4,10; #804B16 7,04 / 6,41 / 6,07.
- Der Wetter-Kasten (`shared/area-weather.component.ts`) skaliert Schrift mit Container-Einheiten: `clamp(10.5px, 2.3cqi, 13px)`; Zusatztexte noch kleiner.

## Goals / Non-Goals

**Goals:**
- Eine zentrale Text-Farbe statt vieler Einzelkorrekturen
- Erscheinungsbild der Knöpfe und Flächen unverändert

**Non-Goals:**
- Kein vollständiges WCAG-Audit aller Seiten (Formulare, Tastatur-Navigation usw.)

## Decisions

**1. Neues Token `--cc-accent-text` = `--amber-700` (#804B16)**
In `styles.css` als `--cc-accent-text: var(--amber-700)`; `a { color: var(--cc-accent-text) }`. Komponenten mit `color: var(--amber-500)` auf hellem Grund (u. a. `menu.component.css`) werden geprüft und auf das Token umgestellt, auf dunklem Grund bleiben sie hell.
*Alternative:* `--amber-600` (#A6611A) – liegt auf dem Papier-Ton #F1ECE1 mit 4,10 : 1 knapp unter der Grenze. *Alternative:* `#8F520F` aus dem Issue – neue Farbe, obwohl `--amber-700` schon existiert und mehr Abstand zur Grenze hat.

**2. Mindestgrößen per `clamp`-Untergrenze**
Im Wetter-Kasten wird die Untergrenze jedes `clamp(...)` auf mindestens 12 px gesetzt, Zusatztexte auf 12 px; Temperatur zusätzlich `font-weight: 700`. Wochentage im Monatskalender 12 px. Damit Spalten bei 375 px nicht überlaufen: im Browser prüfen und ggf. Abstände verringern statt Schrift.
*Alternative:* Wetter-Kasten am Handy umbauen (weniger Tage) – größere Änderung, eigenes Thema.

**3. Absicherung per Test**
Ein Unit-Test berechnet den Kontrast von `--cc-accent-text` zu den drei Papier-Tönen (Formel wie WCAG) und erwartet ≥ 4,5. Ein Test für den Wetter-Kasten prüft, dass bei schmalem Container keine Schrift unter 12 px liegt (`getComputedStyle`).

**4. Messung**
Vorher/Nachher: Lighthouse „Barrierefreiheit“ (Chrome DevTools) für Startseite und Gebietsseite sowie das Browser-Skript aus der Issue-Analyse (Anzahl Texte < 12 px, Anzahl Texte < 4,5 : 1 auf hellem Grund). Werte in den PR.

## Risks / Trade-offs

- [Links wirken dunkler/brauner als bisher] → bewusst; Hover-Farbe bleibt `--cc-rust`. Vorher/Nachher-Screenshots im PR, damit das Team es beurteilen kann.
- [Größere Schrift sprengt den Wetter-Kasten am Handy] → bei 375 px und 320 px prüfen, notfalls Innenabstände verringern.
- [Konflikt mit `design-aufraeumen`] → andere Dateien/Regeln; bei Konflikt `main` nachziehen.
