## Context

Gebiete haben Koordinaten (für Karte und Wetter); Sektoren haben keine eigenen. Alle Zeiten in der App sind österreichische Zeit (`AppTime.Vienna`). Die Gebietsseite zeigt die Sektoren im Gebiets-Explorer (#370).

## Goals / Non-Goals

**Goals:** nachvollziehbare, testbare Berechnung (gut für die Diplomarbeit), Anzeige „von–bis“ pro Sektor, Pflege im Admin und im Import.

**Non-Goals:** Gelände-Schatten, Wandneigung, Filter in der Gebietsliste, Wetter (siehe proposal).

## Decisions

1. **Sonnenstand nach den NOAA-Formeln** (Deklination, Zeitgleichung, Stundenwinkel → Höhe und Azimut). Reine Mathematik in einem eigenen statischen Service `SunExposure`, ohne Bibliothek. Genauigkeit etwa 1 Minute, mehr als ausreichend.
2. **Wann scheint die Sonne auf die Wand?** Bei einer senkrechten Wand mit Ausrichtung *a*: wenn die Sonne über dem Horizont steht (Höhe > 0°) **und** der Winkel zwischen Sonnen-Azimut und *a* kleiner als 90° ist. Berechnet wird in 5-Minuten-Schritten über den Tag; zusammenhängende Schritte ergeben einen Zeitraum, auf 5 Minuten gerundet.
3. **Mehrere Zeiträume möglich:** Eine Nordwand bekommt im Sommer früh am Morgen und spät am Abend Sonne, deshalb ist das Ergebnis eine Liste von Zeiträumen. Keine Sonne → leere Liste („heute keine Sonne“).
4. **Koordinaten vom Gebiet:** Sektoren liegen nah beieinander; die Koordinaten des Gebiets reichen. Ohne Gebiets-Koordinaten oder ohne Ausrichtung → keine Berechnung, die Anzeige fehlt.
5. **Eigener Endpunkt** statt Feld in jeder Sektorliste: Die Berechnung kostet etwas (288 Schritte), und so lässt sich ein beliebiges Datum abfragen. Antwort: `{ date, today: [{from,to}], summer: [...], winter: [...], approximate: true }`.
6. **Admin-Eingabe über Himmelsrichtungen** (N=0, NO=45, O=90, SO=135, S=180, SW=225, W=270, NW=315) mit optionaler Gradzahl für genaue Werte. Gespeichert wird immer die Gradzahl.

## Risks / Trade-offs

- [Berge/Bäume werfen Schatten, die Berechnung zeigt trotzdem Sonne] → immer „ca.“ und der Hinweis „berechnet, ohne Berge und Bäume“.
- [Ausrichtung falsch eingetragen] → Himmelsrichtungs-Auswahl im Formular; Wert ist jederzeit änderbar.
- [Sommerzeit-Umstellung] → Berechnung in UTC, Umrechnung erst für die Anzeige über `AppTime.Vienna`.

## Testwerte

Unit-Tests mit Werten für Linz (48,31° N, 14,29° O), unabhängig berechnet mit der klassischen Stundenwinkel-Formel (Sonnenmitte am Horizont, ohne Lichtbrechung), Toleranz ±6 Minuten:
- 21.06. (MESZ): Höchststand 13:05; Sonne über dem Horizont 05:08–21:01; genau im Osten 08:36, genau im Westen 17:34
  - Südwand: 08:36–17:34 · Ostwand: 05:08–13:05 · Westwand: 13:05–21:01
  - Nordwand: zwei Zeiträume, 05:08–08:36 und 17:34–21:01
- 21.12. (MEZ): Südwand 07:58–16:05 (ganzer Tag), Nordwand keine Sonne
- Sommerzeit-Umstellung (29.03.) ohne Fehler

Hinweis: Kalender nennen Auf-/Untergang mit Lichtbrechung und oberem Sonnenrand, deshalb dort einige Minuten früher bzw. später.

## Migration Plan

Deploy (nullable Spalte, Migration läuft beim Start). Danach Ausrichtung für die bestehenden Sektoren im Admin nachtragen.

## Open Questions

(keine)
