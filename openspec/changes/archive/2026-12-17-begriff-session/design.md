# Design

## Context

- „Termin“ steht in ~70 Template-Stellen (15 Dateien, am meisten `area-detail` 11, `datenschutz` 9, `admin-appointments` 9, `appointment-detail` 8) und 27 Strings in 9 `.ts`-Dateien (Meldungen, `confirm()`-Texte, `.ics`-Export). 6 Spec-Dateien erwarten „Termin“-Texte.
- Fehlermeldungen des Backends werden in der App direkt angezeigt (z. B. `error.error`).

## Goals / Non-Goals

**Goals:**
- Sprachlich korrekte Sätze, nicht bloß Wort-Ersatz („der Termin“ → „die Session“)
- Prüfbar: ein Test findet jedes neue „Termin“ in Templates

**Non-Goals:**
- Keine Code-Umbenennung (`appointment` bleibt im Code)

## Decisions

**1. Manuell Datei für Datei statt Suchen-und-Ersetzen**
Jede Fundstelle wird im Satz angepasst (Artikel, Pronomen „ihn“ → „sie“, Mehrzahl „Termine“ → „Sessions“). Zusammengesetzte Wörter: „Terminplaner“ → „Session-Planer“, „Termin-Details“ → „Session-Details“.
*Alternative:* globales Ersetzen – erzeugt falsche Grammatik („Der Session“).

**2. Sicherungs-Test gegen Rückfälle**
Ein Unit-Test lädt die Template-Dateien nicht (in Karma nicht direkt möglich); stattdessen prüfen die angepassten Komponenten-Specs die sichtbaren Texte der wichtigsten Seiten (Sessions-Seite, Gebietsseite, Startseite) auf „Session“ und das Fehlen von „Termin“. Zusätzlich im PR ein `grep -ri "termin" --include=*.html` mit 0 Treffern außerhalb von Kommentaren.

**3. Rechtliche Seiten**
Datenschutz und Impressum: Begriff ersetzen, Inhalt der Aussagen unverändert. Im PR die geänderten Sätze auflisten, damit das Team sie gegenliest.

**4. Reihenfolge**
Weil viele Templates berührt werden, wird dieser Change nach #495/#503/#504/#507 umgesetzt bzw. vor Umsetzung `main` frisch gezogen.

## Risks / Trade-offs

- [Backend-Meldungen bleiben vorerst „Termin“] → im Proposal als Folge-Issue fürs Backend-Team vermerkt.
- [Viele Merge-Konflikte] → als letzter Change umsetzen, kurze Laufzeit des Branches.
