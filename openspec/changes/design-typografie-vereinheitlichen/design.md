## Context

Die Schriften sind selbst gehostet (`frontend/src/fonts.css`, `assets/fonts/`, OFL-Lizenz). Variablen: `--font-display`, `--font-body`, `--font-mono` in `styles.css`; `--cc-serif`/`--cc-hand` in `design.css`; die Startseite definiert eigene `--home-serif/--home-sans/--home-hand`. Viele Titel setzen `font-weight: 300` und kursive `<em>`-Akzente.

## Goals / Non-Goals

**Goals:** eine Schriftfamilie, eine Skala, eine Stelle für Tokens, weniger geladene Dateien.
**Non-Goals:** neue Farben, neues Seitenlayout, Dunkelmodus.

## Decisions

1. **Variante B (Manrope) als Standard, falls das Team nichts anderes wählt.** Ist schon geladen, deshalb ist kein neuer Download nötig. Bei A (Inter) werden die woff2-Dateien selbst gehostet, wie bisher, damit nichts von Google geladen wird (Datenschutz).
2. **Tokens statt Einzelwerte:** `--font-display` und `--font-body` zeigen auf dieselbe Familie. `--cc-serif`, `--cc-hand` und `--home-*` werden als Aliase auf die neuen Tokens umgeleitet und danach schrittweise entfernt. So bricht nichts auf einmal.
3. **Skala als Tokens:** `--text-h1` … `--text-sm` in `styles.css`. Die `clamp()`-Riesenwerte auf der Startseite werden durch diese ersetzt.
4. **`<em>` in Titeln** bleibt als Farbakzent (orange), aber nicht mehr kursiv.

## Risks / Trade-offs

- [Optisch großer Umbruch kurz vor Abgabe] → Vorher/Nachher-Screenshots für das Team und den Prof, Umsetzung auf einem Branch, Merge erst nach Freigabe.
- [Startseiten-CSS nahe am 20-kB-Budget] → Durch das Entfernen der Sonderwerte wird die Datei kleiner.
