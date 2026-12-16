# Proposal

## Why

Kletterer:innen nutzen die App oft abends, im Zelt oder auf der Hütte. Die helle Oberfläche blendet dann stark, und viele Handys stehen ohnehin auf „dunkel“ (Issue #508).

Eine Bestandsaufnahme zeigt außerdem: Das Design-System verlangt, dass Farben **nur** über zentrale Design-Tokens laufen (Spec `design-system`, „Zentrale Design-Tokens“). Tatsächlich stehen in **50 Komponenten-Dateien 744 feste Farbwerte** (Hex/`rgb()`), z. B. `#CFC9BD` 16×, `#F6F2EA` 13×, `#A8431B` 12× – meist Kopien der Token-Werte. Ohne Aufräumen dieser Werte kann es keinen dunklen Modus geben, weil sie sich nicht umschalten lassen.

## What Changes

- **Schritt 1 – Farben vereinheitlichen:** feste Farbwerte in Komponenten werden durch die vorhandenen Tokens ersetzt; wo ein Token fehlt (z. B. Rahmen-Grau `#CFC9BD`), kommt ein neues zentrales Token dazu. Halbtransparente dunkle Flächen **auf Fotos** (Glas-Chips, Bildverläufe) bleiben, weil sie in beiden Modi gleich aussehen sollen.
- **Schritt 2 – dunkle Variante der Tokens:** Hintergrund, Karten, Text, Rahmen, Akzente bekommen dunkle Werte; Kontrast im dunklen Modus mindestens 4,5 : 1 (wie in #505 / #518 vorgeschlagen).
- **Standard: wie das System** (`prefers-color-scheme`).
- **Umschalter im Benutzermenü:** „Darstellung: Hell · Dunkel · System“; die Wahl wird im Browser gespeichert und gilt auch für nicht angemeldete Besucher (Umschalter dann im Footer).
- **Sonderfälle mit prüfen:** Leaflet-Karten (Bedienelemente, Pins, Beschriftungen; die Kartenkacheln selbst bleiben hell), Diagramme im Logbuch/Admin (Chart.js-Farben), Wetter-Farben, Topo-Linien.

**Nicht Teil dieser Änderung:**
- Keine dunklen Kartenkacheln (bräuchte einen anderen Kartendienst)
- Keine Speicherung der Wahl im Benutzerkonto (Backend) – nur im Browser
- Keine neue Farbpalette für den hellen Modus; der helle Modus sieht nach Schritt 1 gleich aus wie vorher

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `design-system`: neue Anforderungen für einen dunklen Modus mit Umschalter und für die Durchsetzung der zentralen Farb-Tokens in Komponenten

## Impact

- Frontend: `styles.css`, `design.css` (Tokens + dunkle Variante), ca. 50 Komponenten-CSS/TS-Dateien (Farbwerte → Tokens), `menu.component` (Umschalter), neuer kleiner Dienst `theme.service.ts`, Chart-Farben in `user-profile` und `admin-overview`, Footer in `app.html`
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- **Größter Change der Reihe (SP 5)**, berührt fast alle Dateien → **nach** allen anderen offenen Changes umsetzen, insbesondere nach `barrierefreiheit-kontrast` (#518) und `design-aufraeumen` (#455); Empfehlung: nach dem Sprint
- Issue: #508
