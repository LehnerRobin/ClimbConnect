# Proposal

## Why

Der Professor findet das Design weiterhin nicht stimmig (#392, #396). Robin hat dafür einen fertig
entworfenen „Fels-Look“ als Design-Paket freigegeben (16.12.2026): Die App soll wie eine Kletterwand
in Oberösterreich wirken – Kalkfels als Grund, Felskanten statt Papierriss, echte Fotos aus OÖ
statt Stockfotos mit Menschen und ein Seil, an dem beim Scrollen ein Männchen mitklettert.
Issue: #578

## What Changes

- **Kalkfels und Felskanten überall:** neue globale Datei `src/fels.css` mit Kalkfels-Hintergrund,
  Felskanten (oben, unten, beidseitig) und Platz links für das Seil. `page-band` bekommt eine
  Felskante statt des Papierrisses und gilt damit für alle Unterseiten.
- **Seil als Dekoration:** neue Komponente `shared/seil.component.ts` (Umlenker, Seil, Strichmännchen,
  das beim Scrollen klettert – linke Hand mit rechtem Bein, dann umgekehrt; unten steht es auf dem
  Footer). Am PC auf allen Seiten außer dem Admin-Bereich, am Handy nur auf der Startseite.
- **Neue Fotos ohne Menschen:** Kopffotos der Unterseiten und Gebietsfotos aus OÖ von Wikimedia
  Commons (CC-Lizenzen), Nachweise im Footer und in `assets/fels/FOTONACHWEIS.md`.
- **Startseite:** Tiefblick von der Kampermauer als Titelbild, Sessions auf einem Wandfoto.
  **Entfernt:** „ClimbConnect präsentiert“, Laufband, „Community in Zahlen“, Abendlicht
  (`evening-light.component.ts` gelöscht), gepunktete Route.
  **Bleibt (Robins Wunsch):** „Finde dein nächstes Abenteuer“ mit dem Ticket „Nächste Session“.
- **Gebiete ohne eigenes Bild:** mitgelieferte Fotos genau dieses Gebiets (Kampermauer, Adlerhorst,
  Burgfels) über den Namen; sonst eine neutrale Felsstruktur mit „Foto folgt“ (Kopf der
  Gebietsseite, Startseite, Session-Seite). In der Gebietsliste bleibt die Farbfläche mit
  Berg-Symbol aus `gebiete-routen` (#495).
- **Menüleiste** dunkler, damit sie vor hellem Himmel lesbar bleibt.

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung, keine neuen Abhängigkeiten, keine neuen Funktionen
- Kein Dunkler Modus (#508, zurückgestellt), keine neue Schrift oder Typografie-Skala
- Kein Umbau von Seitenaufbau, Navigation oder Admin-Bereich (Admin bleibt ohne Seil, volle Breite)
- Keine echten Wandfotos für Dörnbach und Adlerspitz (bleiben vorerst die bisherigen), kein Löschen
  alter Fotos in `assets/home/` (erst nach Suche im ganzen Repo, eigenes Issue)

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `design-system`: neue Anforderungen für den gemeinsamen Fels-Look (Kalkfels, Felskanten), das
  Seil als reine Dekoration, neutrale Darstellung von Gebieten ohne Foto und Fotonachweise im Footer

## Impact

- Frontend: neu `src/fels.css`, `shared/seil.component.ts` (+ Spec), `shared/design-utils.spec.ts`,
  `assets/fels/`; geändert `styles.css`, `design.css`, `app.*`, `menu.component.css`,
  `page-band.component.*`, `design-utils.ts`, Startseite, Gebietsliste/-seite, Sessions,
  Auth-Seiten, Kletterer, Profile, Impressum; gelöscht `home/evening-light.component.ts`
- Bestehende Anforderungen bleiben gültig und werden im Browser geprüft: Niedriger Kopfbereich am
  Handy, Mindestschrift 12 px, Mindestkontrast, sparsame Eyebrows
- Überschneidung mit Mohameds offenen Changes (`leere-zustaende`, `gebiet-reiter`,
  `begriff-session`) in Startseite und Gebietsseite – kleine Konflikte möglich
- Issue: #578
