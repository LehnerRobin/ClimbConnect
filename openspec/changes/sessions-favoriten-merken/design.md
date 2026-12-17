# Design

## Context

`onlyFavorites` in `appointments-page.component.ts` (#608) ist ein einfaches Feld und startet immer mit `false`.

## Decisions

**1. Browser-Speicher (`localStorage`)**
Schlüssel `cc.sessions.onlyFavorites`, Wert `'1'` = an. Beim Ausschalten wird der Schlüssel gelöscht.
*Alternative:* im Konto speichern – bräuchte Backend und Migration, für einen Anzeige-Filter zu viel.

**2. Lesen nur für Angemeldete**
In `ngOnInit` wird der Wert nur gelesen, wenn der User angemeldet ist. Gäste haben keinen Knopf, also auch keinen Filter.

**3. Fehler abfangen**
Lesen und Schreiben stehen in `try/catch`. Ohne Speicher gilt der Filter nur bis zum Verlassen der Seite.

## Risks / Trade-offs

- [Mehrere User am selben Browser teilen sich die Einstellung] → harmlos, es ist nur ein Anzeige-Filter.
