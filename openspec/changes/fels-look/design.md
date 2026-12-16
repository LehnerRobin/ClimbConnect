# Design

## Context

Robin hat ein fertiges Design-Paket freigegeben (16.12.2026). Es wurde auf Commit `cc3f071` erstellt
und ohne Angular-Build geprüft. Seitdem hat Mohamed 18 Commits gemergt, u. a. `gebietsliste-kompakt`
(#495) mit eigener Lösung für Gebiete ohne Foto. Maßstab für das Aussehen ist die Demo-Seite aus dem
Paket; neu entworfen wird nichts. Motivation: siehe proposal.md.

## Goals / Non-Goals

**Goals:**
- Design-Paket einspielen, ohne neuere Arbeit des Teams zu überschreiben
- Bestehende Anforderungen (Kopfhöhe am Handy, Mindestschrift, Kontrast) bleiben erfüllt

**Non-Goals:**
- Eigene Gestaltungsänderungen über das Paket hinaus
- Bereinigung alter Fotos in `assets/home/`

## Decisions

1. **Patch mit 3-Wege-Abgleich statt Dateien kopieren.** `git apply --3way` spielt nur die Änderungen
   ein; Konflikte zeigen, wo das Team seit `cc3f071` weitergearbeitet hat.
   *Alternative:* fertige Dateien aus `geaenderte-dateien/` drüberkopieren – hätte Mohameds Arbeit gelöscht.
2. **Gebietsliste: Mohameds Struktur, Design-Fotos dazu.** Konflikt nur in `areas-page`. Kompaktes
   Raster und Farbfläche mit Berg-Symbol (#495, archiviert) bleiben; `showPhoto()` erkennt zusätzlich
   die mitgelieferten Gebietsfotos über `hasAreaPhoto()`, das Bild kommt aus `areaImage()`.
   Die alten Regeln für versetzte große Karten aus dem Paket entfallen, der kleinere Abstand über der
   Liste (28 px) wird übernommen.
   *Alternative:* Felsstruktur „Foto folgt“ auch in der Liste – widerspräche der Spec `gebiete-routen`.
3. **Seil als eigene Komponente im App-Rahmen.** Eine Instanz in `app.html`, gesteuert über die
   Route (`nie` im Admin, sonst `nur-pc` bzw. überall auf `/`); `aria-hidden`, `pointer-events: none`,
   Animation per `requestAnimationFrame` nur beim Scrollen, aus bei `prefers-reduced-motion`.
4. **Ein globales Stylesheet `fels.css`** mit CSS-Variablen (`--fels-grund`, `--kante-*`, `--links`)
   statt Werten in jeder Komponente – passt zur Anforderung „Zentrale Design-Tokens“.

## Risks / Trade-offs

- [Paket nie mit `ng build`/`ng test` geprüft] → Build und alle Tests vor der Vorschau; Fehler beheben
- [Unterseiten außerhalb der Demo nie mit dem Look gesehen] → jede Seite bei 1440, 1100 und 390 px ansehen
- [Seil kann Text verdecken oder Dialoge überlagern] → Prüfliste: kein Text unter dem Seil, Overlays darüber
- [Größere Bilder] → `srcset` beim Titelbild; Fotos verkleinert, `gebiet-burgfels.jpg` nur 693 px breit (offen)
- [Konflikte mit Mohameds nächsten Changes auf Startseite/Gebietsseite] → früh mergen, er rebased danach
