# Design

## Context

Heute regelt jede Komponente ihren „läuft gerade“-Zustand selbst, mit eigenem Flag (`submitting`, `sending`, `saving`, `actionRunning`, `uploading`) und eigenem Text („Wird gespeichert...“, „Bitte warten...“, „Speichere …“, „Lädt hoch …“). `login`, `register` und `user-profile` (Profil speichern, Passwort ändern) haben gar kein Flag: der Knopf bleibt klickbar. Für Screenreader gibt es die globale Klasse `.sr-only` (`styles.css`). Lade-Platzhalter für Seiten liegen in `shared/skeleton.component.ts` (#507) – dieses Muster (kleiner Baustein in `shared/`, Bewegung per CSS, `prefers-reduced-motion`) wird übernommen.

## Goals / Non-Goals

**Goals:**
- Ein Baustein, überall gleich aussehend, in der Textfarbe des jeweiligen Knopfs
- Bestehende Flags weiterverwenden – nur fehlende Flags neu anlegen
- Einheitliche Kurztexte: „Speichert …“, „Lädt hoch …“, „Meldet an …“, „Sendet …“

**Non-Goals:**
- Kein zentraler Lade-Service / HTTP-Interceptor, der Knöpfe automatisch sperrt
- Keine neue Knopf-Komponente, die bestehende `cc-btn`-Knöpfe ersetzt

## Decisions

**1. Kleiner Baustein `app-carabiner-spinner` statt Knopf-Komponente.**
Er wird *in* den bestehenden Knopf gesetzt: `@if (saving) { <app-carabiner-spinner /> Speichert … } @else { Speichern }`. *Alternative:* eigene Knopf-Komponente mit `[busy]`-Eingang – würde jeden Knopf umbauen (Klassen, `type="submit"`, Formulare) und mehr Risiko bringen.

**2. Inline-SVG mit `currentColor`, Drehung per CSS-Animation.**
Der Karabiner nimmt automatisch die Schriftfarbe des Knopfs an (dunkler Knopf → heller Karabiner) und braucht keine eigenen Farbwerte; Größe `1em`, damit er zur Schrift passt. *Alternative:* Bild/Icon-Font – keine Farbanpassung, zusätzliche Datei.

**3. Barrierefreiheit getrennt vom Symbol.**
Das SVG ist `aria-hidden="true"`. Der Baustein enthält zusätzlich eine unsichtbare Statusmeldung (`role="status"`, `.sr-only`) mit dem Text aus einem Eingang `label` (Standard „wird gespeichert“). So sagt der Screenreader an, was passiert, ohne „Bild“ vorzulesen. Der sichtbare Kurztext im Knopf bleibt für alle sichtbar.

**4. Doppelklick-Schutz über `[disabled]` plus Abbruch im Handler.**
Knopf `[disabled]="flag"` und im Handler `if (flag) return;` – auch für `type="submit"`, wo Enter im Formular sonst nochmal absenden könnte. Das Flag wird in `next` **und** `error` (bzw. `finalize`) zurückgesetzt.

**5. Breite stabil halten.**
Der Kurztext ist ungefähr so lang wie der normale Text; zusätzlich bekommt der Knopf während der Anfrage keine neue `min-width`-Regel – Springen wird im Browser geprüft (Task-Gruppe 4) und nur bei Bedarf mit `min-width` gelöst.

**6. „Weniger Bewegung“.**
`@media (prefers-reduced-motion: reduce) { animation: none; }` im Baustein – wie bei den Lade-Platzhaltern.

## Risks / Trade-offs

- [Sehr schnelle Antworten lassen den Karabiner nur kurz aufblitzen] → Akzeptiert; kein künstliches Mindest-Anzeigen, das würde die App langsamer wirken lassen
- [Ein vergessenes Zurücksetzen im Fehlerfall sperrt den Knopf dauerhaft] → Pro Knopf ein Test „nach Fehler wieder klickbar“
- [Admin-Uploads liegen in Robins Bereich] → nur Symbol und Text tauschen, keine Logik ändern; im PR erwähnen
