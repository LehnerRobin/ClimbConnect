## Context

Gebiete haben bereits mehrere optionale Text-Infos (Zustieg, Parken, Ausrichtung, Fels – #349), die genauso im Admin-Formular gepflegt und auf der Gebietsseite angezeigt werden. Das Import-Skript legt Gebiete über `POST /api/areas` an und sucht bestehende über den Namen.

## Goals / Non-Goals

**Goals:** Quelle pro Gebiet speichern, im Admin pflegen, öffentlich klein anzeigen, beim Import übernehmen.

**Non-Goals:** Quellen pro Route/Sektor, strukturierte Quellenangaben (Autor, Auflage, Seite einzeln).

## Decisions

1. **Ein freies Textfeld** statt mehrerer Felder (Führer, Auflage, Erschließer): Quellen sind sehr unterschiedlich („eigene Begehung“, „Infos vom Alpenverein“); ein Feld ist einfach zu pflegen. Max. 500 Zeichen.
2. **Gleiches Muster wie die Gebietsinfos (#349):** optionales Feld am `Area`, im selben DTO, leere Eingabe wird als `null` gespeichert.
3. **Anzeige:** unten auf der Gebietsseite in kleiner, grauer Schrift mit Beschriftung „Quelle:“. So ist sie sichtbar, stört aber nicht.
4. **Import nie überschreibend:** Das Skript setzt die Quelle nur, wenn das Gebiet noch keine hat. Eine im Admin bearbeitete Quelle geht beim erneuten Import nicht verloren.

## Risks / Trade-offs

- [Quelle fehlt bei alten Gebieten] → Feld ist optional; Admins können sie nachtragen.
- [Freitext uneinheitlich] → Beispiel als Platzhalter im Formular gibt das Format vor.

## Migration Plan

Deploy (Migration fügt eine nullable Spalte hinzu, läuft beim Start automatisch). Danach Quellen für bestehende Gebiete im Admin nachtragen.

## Open Questions

(keine)
