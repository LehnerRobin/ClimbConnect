# Proposal

## Why

Der Filter „Favoriten“ auf der Sessions-Seite (#608) ist bei jedem Besuch wieder aus. Wer immer nur seine Lieblingsgebiete sehen will, muss ihn jedes Mal neu einschalten (Issue #618).

## What Changes

- Die Sessions-Seite **merkt sich im Browser**, ob „Favoriten“ an oder aus ist.
- Beim nächsten Besuch ist der Filter für **angemeldete** User wieder so wie zuletzt.
- **Gäste** sehen den Filter nicht; für sie bleibt die Seite wie bisher, auch wenn noch etwas gespeichert ist.
- Ist der Browser-Speicher nicht verfügbar (z. B. privater Modus), funktioniert der Filter wie bisher, nur ohne Merken.

**Nicht Teil dieser Änderung:**
- Kein Speichern im Konto (Backend) – nur im Browser
- Keine Änderung am Aussehen

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `sessions`: der Favoriten-Filter wird für den nächsten Besuch gemerkt

## Impact

- Frontend: `appointments-page.component.ts` und deren Spec
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Issue: #618
