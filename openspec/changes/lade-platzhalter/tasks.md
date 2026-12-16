# Tasks

## 1. Baustein (#507)

- [ ] 1.1 `shared/skeleton.component.ts` mit Varianten `card`, `row`, `text`, `title` und `count`, Schimmer per CSS, aus bei `prefers-reduced-motion`, Flächen `aria-hidden` – Tests: richtige Anzahl/Variante gerendert, Flächen sind `aria-hidden`

## 2. Einsetzen (#507)

- [ ] 2.1 Gebietsliste: Lade-Text durch 6 Karten-Platzhalter ersetzen, Bereich mit `aria-busy` und unsichtbarem „Gebiete werden geladen“ – Test: im Ladezustand Platzhalter statt Text
- [ ] 2.2 Gebietsseite: Kopf (Titel + 3 Textzeilen) und Inhaltsbereich als Platzhalter – Test: im Ladezustand Platzhalter statt Text
- [ ] 2.3 Sessions-Seite: Listenzeilen-Platzhalter – Test: im Ladezustand Platzhalter statt Text; im Browser kein Verrutschen von Kalender/Filter
- [ ] 2.4 Logbuch: Lade-Flag für Profil/Statistik/Begehungen, solange Platzhalter – Test: im Ladezustand Platzhalter statt leerer Bereiche

## 3. Abschluss

- [ ] 3.1 Im Browser mit gedrosseltem Netz (DevTools „Slow 4G“) alle 4 Seiten geprüft, Vorher/Nachher-Screenshots im PR; Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC + Handy)

## Workflow follow-up

- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #507 schließt über den PR
- Später: übrige Lade-Texte (Routenseite, Session-Detail, Formulare) auf den Baustein umstellen – eigenes Issue
