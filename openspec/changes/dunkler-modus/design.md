# Design

## Context

- Tokens: 51 in `styles.css` (`--paper-*`, `--ink-*`, `--amber-*` …), 15 in `design.css` (`--cc-paper`, `--cc-text`, `--cc-accent` …).
- 744 feste Farbwerte in 50 Komponenten-Dateien; häufigste: `#CFC9BD` (16), `#F6F2EA` (13), `#A8431B` (12), `#8A3417` (10), `#5A544A` (10), `#1C1A16` (10), `#FFFFFF` (9), `#FFFDF8` (9). Spitzenreiter: `admin.component.css` (39), `home-page.component.css` (38), `area-detail.component.css` (24), `area-explorer.component.css` (21), `menu.component.css` (16).
- Kein `prefers-color-scheme`/`color-scheme` im Code. Diagramme: Chart.js in `user-profile` und `admin-overview` mit festen Farben.

## Goals / Non-Goals

**Goals:**
- Dunkler Modus durch Umschalten der Tokens, nicht durch Sonderregeln pro Komponente
- Heller Modus nach der Token-Umstellung pixelgleich (bis auf Rundungen)

**Non-Goals:**
- Keine dunklen Kartenkacheln, kein Konto-Feld fürs Backend

## Decisions

**1. Zwei Phasen in einem Change, getrennte PRs**
Phase A (Token-Umstellung, heller Modus unverändert) und Phase B (dunkle Werte + Umschalter) werden als zwei PRs umgesetzt. Phase A ist auch ohne dunklen Modus wertvoll (erfüllt die bestehende Spec) und lässt sich per Vorher/Nachher-Screenshots risikoarm prüfen.
*Alternative:* alles in einem PR – riesiger Diff, schwer zu reviewen.

**2. Umschalten über ein Attribut am `<html>`**
`data-theme="light|dark"` am `<html>`-Element; die dunklen Werte stehen in `[data-theme="dark"] { … }` sowie in `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { … } }`. Dazu `color-scheme: light dark`, damit Formularfelder und Scrollbalken passen.
*Alternative:* nur `@media` – dann gäbe es keine eigene Wahl.

**3. `ThemeService` + Inline-Skript gegen Aufblitzen**
`theme.service.ts` liest/speichert die Wahl in `localStorage` (`cc-theme`: `light|dark|system`) und setzt das Attribut. Ein kurzes Inline-Skript in `index.html` setzt das Attribut **vor** dem Start von Angular, damit nichts hell aufblitzt.

**4. Umschalter**
Im Benutzermenü (angemeldet) ein Eintrag „Darstellung“ mit drei Optionen (Radiogruppe); für Gäste derselbe kleine Umschalter im Footer.

**5. Sonderfälle**
Chart.js liest die Farben beim Erzeugen aus den Tokens (`getComputedStyle`) und wird bei Moduswechsel neu gezeichnet. Leaflet-Bedienelemente/Pins/Beschriftungen bekommen Token-Farben; Kacheln bleiben hell. Fotos-Abdunklungen bleiben feste `rgb()`-Werte (Ausnahme laut Spec).

## Risks / Trade-offs

- [Riesiger Diff in Phase A, Konflikte mit allen offenen Changes] → zuletzt umsetzen (nach #455, #495, #497, #499, #502, #503, #505, #507), Dateien in kleinen Commits je Bereich.
- [Heller Modus verändert sich versehentlich] → Vorher/Nachher-Screenshots der Hauptseiten in Phase A, Farbwerte 1:1 auf Tokens abbilden.
- [Helle Kartenkacheln im dunklen Modus] → bewusst akzeptiert, im Proposal vermerkt.
