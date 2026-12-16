# Proposal

## Why

Der Professor hat Design und Schrift als zu unruhig bewertet (#392), und die Ideensammlung #389 sagt dasselbe: Fast jeder Abschnitt hat eine kleine Großbuchstaben-Überschrift mit weiter Laufweite („Eyebrow“) über der eigentlichen Überschrift, einzelne Hinweise sind als türkise „Notizen“ abgesetzt, und am Handy nimmt das Kopf-Foto auf Unterseiten fast den ganzen ersten Bildschirm ein. Inhalte beginnen dadurch spät, und die Seiten wirken verspielt statt professionell (Issue #453).

## What Changes

- **Eyebrows sparsam:** höchstens eine Eyebrow pro Seite – im Kopfbereich als Ortsangabe (z. B. „Sektor · Schattenwand“). Abschnittsüberschriften im Inhalt stehen ohne Eyebrow. Die verbleibenden Eyebrows bekommen eine ruhigere Laufweite.
- **Keine Notiz-Akzente mehr auf Unterseiten:** die türkis-fetten „Notizen“ (`cc-hand`, z. B. „kleiner Spickzettel“, „Umlenker erreicht …“) werden zu normalem Text oder entfallen, wenn sie nur Dekoration sind. Die Klasse wird entfernt.
- **Kopf-Fotos am Handy halb so hoch:** auf Bildschirmen bis 900 px Breite wird der Kopfbereich der Unterseiten deutlich niedriger (weniger Innenabstand, flacherer Abriss-Rand), auch bei Login/Registrierung. Der Inhalt beginnt im ersten Bildschirm.
- **Vorher/Nachher-Screenshots** (Handy + PC) für die wichtigsten Seiten im Umsetzungs-PR.

**Nicht Teil dieser Änderung:**
- Keine neue Schrift, keine neuen Farben, keine Änderung der Typografie-Skala
- Startseite bleibt wie sie ist (dort sind Eyebrows und großes Foto gewollt)
- Kein Umbau von Seitenaufbau oder Navigation, keine neuen Funktionen
- Admin-Bereich bleibt unverändert (wurde gerade in `admin-bedienung` neu gestaltet)

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `design-system`: neue Anforderungen für sparsame Eyebrows, keine Notiz-Akzente auf Unterseiten und niedrige Kopfbereiche am Handy

## Impact

- Frontend: `design.css` (Eyebrow-Stil, `cc-hand` entfernen), `shared/page-band.component.css` (Höhen am Handy), Templates von ca. 19 Unterseiten (Eyebrows entfernen) und 6 Stellen mit `cc-hand`
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Bestehende Tests, die Eyebrow-Texte erwarten, werden angepasst
- Issue: #455 (Umsetzung)
