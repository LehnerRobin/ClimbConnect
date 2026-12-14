# Tasks

## 1. Beschreibung einklappen (#503)

- [ ] 1.1 CSS: Gebietsbeschreibung bis 600 px auf 3 Zeilen kürzen, Klasse `is-expanded` hebt das auf, Knopf über 600 px ausgeblendet – im Browser bei 375 px und 1366 px geprüft
- [ ] 1.2 Knopf „mehr lesen ▾“ / „weniger ▴“ mit `aria-expanded` und `aria-controls`; Signal `expanded` schaltet um – Test: Klick klappt auf und zu, `aria-expanded` stimmt
- [ ] 1.3 Knopf nur bei abgeschnittenem Text (Messung `scrollHeight > clientHeight`, `ResizeObserver`, im `ngOnDestroy` getrennt) – Tests: lange Beschreibung zeigt Knopf, kurze nicht

## 2. Abschluss

- [ ] 2.1 Bei „Steinbruch Dörnbach“ (375 × 812 px) endet der Kopfbereich im ersten Bildschirm, Vorher/Nachher-Screenshot im PR; Tests grün (Backend + Frontend) und lokal im Browser geprüft

## Workflow follow-up

- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #503 schließt über den PR
