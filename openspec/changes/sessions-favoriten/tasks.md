# Tasks

## 1. Filter auf der Sessions-Seite (#608)

- [x] 1.1 `onlyFavorites` und `toggleFavorites()` in `appointments-page.component.ts`; `filtered` berücksichtigt Lieblingsgebiete – Tests: nur Favoriten in Liste und Kalender, Ausschalten zeigt wieder alles
- [x] 1.2 `areaOptions` zeigt bei eingeschaltetem Filter nur Lieblingsgebiete; gewähltes Nicht-Favoriten-Gebiet wird zurückgesetzt – Tests für beide Fälle
- [x] 1.3 Knopf „Favoriten“ mit Herz (nur angemeldet), Hinweis bei fehlenden Lieblingsgebieten, Text bei leerer Liste – Test `hasNoFavorites`
- [x] 1.4 Favoriten beim Öffnen der Seite laden; Mock für `FavoritesService` in den Specs, die die Sessions-Seite bauen

## 2. Abschluss

- [x] 2.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft: PC und Handy, mit und ohne Lieblingsgebiete, nicht angemeldet

## Workflow follow-up

- Nach dem Merge: Change archivieren (`/openspec-archive-change`), Issue #608 schließt über den PR
