## Why

Der Professor hat am 04.12.2026 angemerkt, dass die **Schrift nicht zum Design passt** und ihm das Design insgesamt nicht gefällt (Issue #396). Die App mischt drei Schriften:
- Fraunces: dünne Zierschrift (Serif) für Titel, mit kursiven orangen Akzenten
- Manrope: Fließtext
- Caveat: Handschrift

Dazu kommen Riesen-Überschriften (`clamp(48px, 7vw, 108px)`). Die Startseite nutzt eigene `--home-*`-Werte und sieht anders aus als die Unterseiten. Für eine App mit Graden, Wetter und Terminen wirkt das verspielt und uneinheitlich.

## What Changes

- **Eine Schriftfamilie** für die ganze App, mit wenigen klaren Gewichten (Text 400, Hervorhebung 600, Titel 800). Keine dünne Zierschrift, keine Handschrift, keine kursiven Titel-Akzente.
- **Feste Überschriften-Skala** (h1 40 px, h2 30 px, h3 20 px, Text 16 px, klein 14 px). Auf großen Bildschirmen höchstens leicht größer, nicht 108 px.
- **Ein Satz Design-Tokens** (Schrift, Farben, Abstände, Radien) in `styles.css`/`design.css` für alle Seiten. Die `--home-*`-Sonderwerte der Startseite entfallen.
- Kleine GROSSBUCHSTABEN-Überschriften („Eyebrows“) nur noch dort, wo sie Orientierung geben.
- Nicht mehr benötigte Schriftdateien (Fraunces, Caveat) werden entfernt. Die Seite lädt dadurch schneller.

### Schrift-Varianten (Entscheidung durch das Team)

Gerendert auf der echten Startseite, siehe `varianten/`:

| Datei | Variante | Eindruck |
|---|---|---|
| `0-aktuell.jpg` | heute: Fraunces + Manrope + Caveat | verspielt, Magazin-Stil |
| `a-inter.jpg` | **A – Inter** | neutral, technisch, sehr gut lesbar |
| `b-manrope.jpg` | **B – nur Manrope** | modern, rund, freundlich; schon in der App, keine neue Schrift |
| `c-barlow.jpg` | **C – Barlow Condensed + Barlow** | sportlich/Outdoor, Titel in Großbuchstaben, sehr laut |

**Entscheidung Team (Robin, 04.12.2026): B – nur Manrope.** (Empfehlung Claude war ebenfalls B.) Die Schrift ist schon eingebunden und lizenzfrei (OFL), es ist kein neuer Download nötig, und sie wirkt modern ohne Zierelemente. A ist die neutrale Alternative.

## Not in scope

- Farben bleiben (Papier-Beige, Anthrazit, Orange-Akzent). Sie werden nur zentral gebündelt.
- Kein neues Layout der einzelnen Seiten (Unter-Reiter der Gebietsseite usw. → Ideensammlung #389)
- Handy-Feinschliff der Startseiten-Karte (eigenes Issue)
- Dunkler Modus

## Capabilities

### New Capabilities
- `design-system`: einheitliche Schrift, Typografie-Skala und Design-Tokens für alle Seiten

### Modified Capabilities
<!-- keine -->

## Impact

- Frontend: `styles.css`, `design.css`, `fonts.css`, `assets/fonts/`, Startseite (`features/home/*`), Seitenköpfe (`page-band`), Menü/Fußzeile, alle Komponenten mit eigener `font-family`/`--home-*`
- Keine Backend- oder API-Änderung
- Robin/Team entscheidet die Variante vor der Umsetzung
