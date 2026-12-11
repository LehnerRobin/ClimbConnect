## Context

Gebiete haben bereits mehrere optionale Text-Infos (Zustieg, Parken, Ausrichtung, Fels – #349), die im Admin-Formular gepflegt und auf der Gebietsseite angezeigt werden. Das Import-Skript legt Gebiete über `POST /api/areas` an und sucht bestehende über den Namen.

## Goals / Non-Goals

**Goals:** Erschließer pro Gebiet speichern, im Admin pflegen, öffentlich klein und wertschätzend anzeigen, beim Import übernehmen.

**Non-Goals:** Quellenangaben zu Kletterführern, Erschließer pro Route/Sektor.

## Decisions

1. **Nur Erschließer, keine Kletterführer.** Fotos, Linien und Texte sind eigene Arbeit; Routennamen, Grade und ungefähre Verläufe sind Fakten. Eine Quellenangabe würde rechtlich nichts absichern (ob eine Übernahme erlaubt ist, hängt nicht davon ab, ob man sie angibt). Die eigentliche Absicherung – Erlaubnis von Autor:innen bei Gebieten, deren Daten überwiegend aus einem Führer stammen, oder eigene Erhebung – liegt außerhalb der App (siehe `ClimbConnect_Gebiete/Rechtliches_und_Offenes.md`).
2. **Ein freies Textfeld** (max. 300 Zeichen): Erschließung ist sehr unterschiedlich (eine Person, ein Verein, mehrere Phasen, Sanierung). Leere Eingabe → `null`.
3. **Gleiches Muster wie die Gebietsinfos (#349)** im Model, DTO und Formular.
4. **Anzeige:** unten auf der Gebietsseite, kleine Schrift: „Erschlossen von: … – danke!“.
5. **Import nie überschreibend:** Das Skript setzt den Wert nur, wenn das Gebiet noch keinen hat.

## Risks / Trade-offs

- [Erschließer unbekannt] → Feld optional; lieber leer als geraten.
- [Personen wollen nicht genannt werden] → Admin entfernt den Eintrag auf Wunsch sofort; bevorzugt Vereine statt Privatpersonen nennen.

## Migration Plan

Deploy (Migration fügt eine nullable Spalte hinzu, läuft beim Start automatisch). Danach Erschließer für bestehende Gebiete nachtragen, soweit bekannt.

## Open Questions

(keine)
