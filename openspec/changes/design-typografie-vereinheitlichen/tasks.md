## 1. Entscheidung

- [ ] 1.1 Team wählt die Schrift-Variante (A Inter / B Manrope / C Barlow) anhand von `varianten/`
- [ ] 1.2 Optional: Variante dem Professor zeigen

## 2. Tokens und Schriften

- [ ] 2.1 `styles.css`: `--font-display`/`--font-body` auf die gewählte Familie, Typografie-Skala `--text-*` ergänzen
- [ ] 2.2 `design.css`: `--cc-serif`/`--cc-hand` auf die neuen Tokens umleiten, Klassen `.cc-hand` entschärfen
- [ ] 2.3 `fonts.css` + `assets/fonts/`: Fraunces und Caveat entfernen (ggf. neue Schrift selbst hosten)

## 3. Seiten umstellen

- [ ] 3.1 Startseite: `--home-*`-Schriftvariablen entfernen, Überschriften auf die Skala, Handschrift-Notizen entfernen/ersetzen
- [ ] 3.2 Seitenköpfe (page-band), Menü, Fußzeile
- [ ] 3.3 Übrige Komponenten mit eigener `font-family` oder `font-weight: 300` (grep) auf Tokens umstellen

## 4. Prüfen

- [ ] 4.1 Vorher/Nachher-Screenshots (Start, Gebiete, Gebiet, Sessions, Logbuch) in 1366 px
- [ ] 4.2 Frontend-Tests + Production-Build grün, lokal im Browser geprüft
