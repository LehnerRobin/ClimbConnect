# Proposal

## Why

Die Gebietsliste (`/areas`) zeigt die 53 Gebiete als sehr große Magazin-Karten untereinander (Foto 440 px hoch, jede zweite Karte zusätzlich 90 px versetzt). Die Seite ist dadurch rund 24.600 px lang, man kann Gebiete kaum vergleichen, und weil die meisten Gebiete noch kein eigenes Foto haben, wiederholen sich vier Platzhalter-Fotos ständig (54 Bilder, 4 verschiedene). Das wirkt unfertig und fällt bei der Präsentation sofort auf (Issue #495).

## What Changes

- **Kompaktes Raster** statt Magazin-Karten: PC 3 Spalten, Tablet 2, Handy 1; Foto ca. 160 px hoch, kein Versatz mehr.
- **Kompakte Karte** mit dem Wichtigsten auf einen Blick: Name, Ort, Ø-Grad, Anzahl Routen (Summe der Gradbereiche), Routen je Gradbereich, Leute heute bzw. jetzt dort, Sperre, Favoriten-Herz.
- **Beschreibung gekürzt** auf höchstens 2 Zeilen; die Chips „Termine heute“ und „nächste 7 Tage“ werden zu einer kurzen Zeile zusammengefasst, damit jede Karte gleich hoch ist.
- **Kein Platzhalter-Foto mehr in der Liste:** Gebiete ohne eigenes Foto (`imageUrl` leer) oder mit nicht ladbarem Foto zeigen eine ruhige Farbfläche mit Berg-Symbol statt eines sich wiederholenden Stock-Fotos.
- **Vorher/Nachher-Screenshots** (Handy + PC) im Umsetzungs-PR.

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung, keine neuen Daten oder Felder
- Startseite („Beliebte Klettergebiete“), Gebietsseite und Admin bleiben unverändert – dort bleiben die Ersatzfotos
- Suche, Sortierung, Favoriten-Filter, Umschalter Liste/Karte und die Karte selbst bleiben wie sie sind
- Kein zusätzlicher Umschalter „Kacheln / Liste“ (aus dem Issue als optional markiert) – kann bei Bedarf ein eigenes Issue werden
- Kopfbereich (Page-Band) der Seite bleibt; den passt Robin in `design-aufraeumen` an

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `gebiete-routen`: neue Anforderung für eine kompakte, vergleichbare Gebietsliste ohne wiederholte Platzhalter-Fotos

## Impact

- Frontend: `features/areas/areas-page.component.html/.css/.ts` (+ Spec), evtl. kleine Hilfsfunktion in `shared/design-utils.ts`
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Mögliche Überschneidung mit `design-aufraeumen` (Robin, #455): der entfernt Eyebrows auch auf der Gebietsseite – kleine Konflikte in `areas-page.component.html` beim Mergen möglich, inhaltlich unabhängig
- Issue: #495
