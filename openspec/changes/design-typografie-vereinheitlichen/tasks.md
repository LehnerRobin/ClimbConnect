## 1. Entscheidung

- [x] 1.1 Team wählt die Schrift-Variante (A Inter / B Manrope / C Barlow) anhand von `varianten/`
- [ ] 1.2 Optional: Variante dem Professor zeigen

## 2. Tokens und Schriften

- [x] 2.1 `styles.css`: `--font-display`/`--font-body` auf die gewählte Familie, Typografie-Skala `--text-*` ergänzen
- [x] 2.2 `design.css`: `--cc-serif`/`--cc-hand` auf die neuen Tokens umleiten, Klassen `.cc-hand` entschärfen
- [x] 2.3 `fonts.css` + `assets/fonts/`: Fraunces und Caveat entfernen (ggf. neue Schrift selbst hosten)

## 3. Seiten umstellen

- [x] 3.1 Startseite: `--home-*`-Schriftvariablen entfernen, Überschriften auf die Skala, Handschrift-Notizen entfernen/ersetzen
- [x] 3.2 Seitenköpfe (page-band), Menü, Fußzeile
- [x] 3.3 Übrige Komponenten mit eigener `font-family` oder `font-weight: 300` (grep) auf Tokens umstellen

## 4. Prüfen

- [x] 4.1 Vorher/Nachher-Screenshots (Start, Gebiete, Gebiet, Sessions, Logbuch) in 1366 px
- [x] 4.2 Frontend-Tests + Production-Build grün, lokal im Browser geprüft
