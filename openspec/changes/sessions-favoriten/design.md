# Design

## Context

- Die Sessions-Seite (`appointments-page`, #230) lädt alle Sessions des sichtbaren Kalenderrasters und filtert sie im Frontend nach Gebiet (`filtered`). Kalender (`dayStats`) und Liste (`groups`) bauen beide auf `filtered` auf.
- `FavoritesService` (#181) kennt die Lieblingsgebiete des angemeldeten Users (`isFavorite(id)`, `favoriteIds`) und lädt sie beim ersten Zugriff vom Backend.

## Goals / Non-Goals

**Goals:**
- Ein Filter, der Liste und Kalender gleichzeitig betrifft
- Keine neue Anfrage ans Backend pro Klick

**Non-Goals:**
- Kein Speichern des Filters (weder im Browser noch im Konto)

## Decisions

**1. Filter im Frontend, in `filtered`**
`filtered` prüft zusätzlich `onlyFavorites → favoritesService.isFavorite(a.areaId)`. Weil Kalender und Liste darauf aufbauen, ändern sich beide ohne weiteren Code.
*Alternative:* eigener Backend-Parameter `?nurFavoriten=true` – unnötig, die Sessions des Monats sind schon geladen.

**2. Favoriten beim Öffnen der Seite laden**
In `ngOnInit` wird `favoritesService.favoriteIds` einmal gelesen (nur wenn angemeldet). So ist die Liste schon da, wenn der Knopf das erste Mal gedrückt wird.

**3. Gebietsauswahl passt sich an**
`areaOptions` liefert bei eingeschaltetem Filter nur Lieblingsgebiete. Ein gewähltes Gebiet, das kein Favorit ist, wird beim Einschalten auf „Alle Gebiete“ zurückgesetzt – sonst wäre die Liste immer leer.

**4. Aussehen wie auf der Gebietsliste**
Gleiches Herz-Symbol und gleiche Akzentfarbe im aktiven Zustand wie der Favoriten-Knopf auf der Gebietsliste; `aria-pressed` für Screenreader.

## Risks / Trade-offs

- [Favoriten noch nicht geladen, wenn der Knopf sehr schnell gedrückt wird] → kurz der Hinweis „keine Lieblingsgebiete“, danach stimmt die Anzeige (Laden in `ngOnInit` macht das sehr unwahrscheinlich).
