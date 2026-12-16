# Design

## Context

Alle Unterseiten nutzen `app-page-band` (Foto, Verlauf, Abriss-Rand unten) und die globalen Klassen aus `design.css`. Eyebrows sind die Klasse `.cc-eyebrow` (12 px, 800, Laufweite 0,3 em, Großbuchstaben) – sie steht im Kopf jeder Unterseite und zusätzlich über den meisten Abschnitts-Überschriften (`cc-section-head`). `.cc-hand` ist nach dem Schriftwechsel keine Handschrift mehr, sondern ein türkis-fetter Akzent an 6 Stellen. Der Kopfbereich hat am Handy 130 px Innenabstand oben (Platz für das Glas-Menü) und 96 px unten.

## Goals / Non-Goals

**Goals:**
- Änderung zentral, wo möglich (CSS), und nur dort in Templates, wo Eyebrows wirklich entfernt werden
- Messbar prüfen: Kopfhöhe bei 390 × 844 px im Browser messen, vorher/nachher

**Non-Goals:**
- Keine Änderung an `home` und am Admin-Bereich

## Decisions

1. **Eyebrows im Template entfernen statt per CSS verstecken.** Ein verstecktes Element bleibt für Screenreader und Tests vorhanden und verwirrt; wo die Eyebrow eine echte Information trägt (z. B. „Topo · Schattenwand“), wandert diese in die Überschrift oder einen normalen Untertitel.
   *Alternative:* `.cc-section-head .cc-eyebrow { display:none }` – schneller, hinterlässt aber toten Inhalt.
2. **Eyebrow-Stil ruhiger:** Laufweite 0,3 em → 0,14 em, Schriftgröße bleibt 12 px. Der Strich davor (`::before`) auf dunklem Grund bleibt im Kopfbereich.
3. **`.cc-hand` ersatzlos löschen.** Die 6 Texte werden zu `cc-small` bzw. normalem Text; rein dekorative Notizen („so sehen es die anderen →“, „Grad“-Notiz über dem großen Grad, „Umlenker erreicht …“) entfallen oder werden zu einer normalen Beschriftung.
4. **Kopfbereich am Handy:** in `page-band.component.css` bei `max-width: 900px` Innenabstand oben auf die Höhe des Menüs plus etwas Luft (ca. 92 px) und unten auf ca. 44 px, Abriss-Rand von 56 px auf 28 px; `band-tall` (Login/Registrierung) bekommt am Handy dieselben Werte. Eine globale Änderung trifft alle 17 Unterseiten gleich.
5. **Vorher/Nachher-Screenshots** werden im Browser (390 px und 1440 px) aufgenommen und als Dateien unter `docs/design/vorher-nachher/` im Umsetzungs-PR eingecheckt, damit sie im PR sichtbar und später für die Diplomarbeit verfügbar sind.

## Risks / Trade-offs

- [Unterseiten mit langem Titel oder vielen Knöpfen im Kopf werden trotzdem höher als 45 %] → Anforderung gilt „sofern der Inhalt es zulässt“; im Test die Hauptseiten messen (Gebiete, Gebiet, Route, Sessions, Profil, Login).
- [Glas-Menü überlappt den Titel, wenn der obere Abstand zu klein wird] → Menühöhe im Browser messen und Abstand daran ausrichten.
- [Tests prüfen Eyebrow-Texte] → betroffene Specs anpassen; Suche nach `cc-eyebrow` in `*.spec.ts` vorab.
- [Screenshots vergrößern das Repo] → nur wenige komprimierte JPGs (≈ 6 × 2 Bilder).
