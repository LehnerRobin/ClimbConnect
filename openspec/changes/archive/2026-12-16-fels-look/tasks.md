# Tasks

## 1. Einspielen

- [x] 1.1 Branch `feat/fels-look` von aktuellem `main`, neue Dateien aus dem Paket kopiert (`fels.css`, `seil.component.ts` + Spec, `design-utils.spec.ts`, `assets/fels/`) – keine bestehende Datei überschrieben
- [x] 1.2 Patch mit `git apply --3way` eingespielt; Konflikt in `areas-page` (ts/html/css) zugunsten von Mohameds kompakter Liste (#495) gelöst, Gebietsfotos über `hasAreaPhoto()`/`areaImage()` ergänzt
- [x] 1.3 Reste gesucht: `areaFallbackPhoto`, `AREA_FALLBACK_PHOTOS`, `marquee`, `evening-light`, `band-tear` kommen nicht mehr vor

## 2. Bauen und testen

- [x] 2.1 `npm ci`, `ng build` ohne Fehler und ohne „Budget exceeded“
- [x] 2.2 `ng test`: alle Tests grün inkl. neuer `seil.component.spec.ts` und `design-utils.spec.ts`

## 3. Im Browser prüfen (1440, 1100, 390 px)

- [x] 3.1 Start ausgeloggt und eingeloggt („Dein Überblick“), mit kommender Session: „Finde dein nächstes Abenteuer“ + Ticket „Nächste Session“ lesbar
- [x] 3.2 Gebiete (Liste und Karte, mit und ohne Foto), Gebietsseite, Routensuche, Routenseite
- [x] 3.3 Sessions, Session-Detail, Session-Formular, Login, Registrieren, Passwort vergessen
- [x] 3.4 Logbuch, Profil, öffentliches Profil, Kletterer, Impressum, Datenschutz, Admin (kein Seil, volle Breite)
- [x] 3.5 Kein waagrechtes Scrollen, kein Text unter dem Seil, Overlays über dem Seil, Seil endet am Footer nach Seitenwechsel
- [x] 3.6 Bestehende Anforderungen: Kopf der Gebietsliste am Handy ≤ 380 px (377 px; oben 4 px weniger, unten Platz für die Felskante), Login ohne Scrollen – Schrift < 12 px nur in älteren Teilen (`dudes`, Kartenlegende), gehört zu #538
- [x] 3.7 Nachbesserungen nach Robins Sichtung: Session-Titel im Ticket am Handy 34 px ohne Umbruch im Wort; neue Seite beginnt oben (`withInMemoryScrolling`), damit das Seil-Männchen oben startet

## 4. Freigabe und PR

- [x] 4.1 Robin sieht die Seite lokal und sagt Ja; danach Issue anlegen (Text von Robin freigegeben)
- [x] 4.2 Commit, Push, PR mit Screenshots; Hinweis „Merge geht automatisch live“, Mohamed und Faru schauen vorher drüber
- [x] 4.3 Tests grün (Backend + Frontend) und lokal im Browser geprüft
