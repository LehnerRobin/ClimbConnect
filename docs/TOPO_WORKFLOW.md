# Topos einpflegen – Ablauf

Stand: 03.12.2026 · Issue #313 (Werkzeuge), #306 (Backend), #307/#308 (Anzeige/Editor), #309 (Fotos)

Ziel: Ihr macht die Fotos, Claude zeichnet die Linien nach und spielt alles in die App ein.
Pro Sektor dauert das wenige Minuten.

```
eigenes Wandfoto ─┐
                  ├─► Claude: Raster + Abgleich ─► topo.json ─► preview.jpg (prüfen) ─► Import in die App
Führer-Topo ──────┘
```

---

## 0. Gebiete als Platzhalter anlegen (einmalig, #315)

Die erfundenen Beispiel-Gebiete sind auf der Live-Seite entfernt (Admin → „Beispieldaten entfernen“).
Die echten Gebiete kommen zuerst als **Platzhalter** – nur Name, Ort und Koordinaten, ohne Routen.
Die App zeigt dort „Routen werden gerade eingepflegt“.

```bash
# Liste der Gebiete: topos/areas.json (Vorlage: tools/topo/beispiel/areas.json)
python tools/topo/import_areas.py topos/areas.json --dry-run
python tools/topo/import_areas.py topos/areas.json --api https://climbconnect.duckdns.org
```

Vorhandene Gebiete (gleicher Name) werden nur ergänzt, nie überschrieben.

## 1. Fotos machen (ihr, am Fels)

- **Wandfoto:** frontal, mit etwas Abstand, ganze Wand vom Einstieg bis zu den Umlenkern drauf.
  Querformat, gleichmäßiges Licht (bewölkt oder Wand im Schatten). Keine erkennbaren Personen.
  Lange Wand → 2–3 Fotos mit Überlappung, jedes wird ein eigenes Topo.
- **Führer-Topo:** Foto oder Scan der passenden Seite aus dem Kletterführer. Dient **nur als Vorlage**
  und kommt **nicht** in die App und nicht ins Repo.
- Wenn möglich: Fotos direkt vom Einstieg der markantesten Routen (z. B. erster Haken, Kante, Riss),
  das hilft beim Abgleich.

**iPhone-Fotos**

- Das iPhone speichert standardmäßig als **HEIC**. Die Werkzeuge können das (`pillow-heif` aus
  `tools/topo/requirements.txt`), einfacher ist aber: *Einstellungen → Kamera → Formate →
  „Maximale Kompatibilität“* – dann sind es gleich JPEGs.
- **In der App** direkt am iPhone hochladen ist immer problemlos: iOS wandelt beim Hochladen in
  JPEG um. Am Windows-PC kann Chrome HEIC nicht lesen – die App sagt das dann auch.
- Fotos **nicht über WhatsApp** schicken (verkleinert stark). Besser Kabel, iCloud oder AirDrop –
  für genaue Linien zählt die volle Auflösung.

## 2. Ordner anlegen (ihr)

Im Projekt gibt es den Ordner `topos/`. Er ist in `.gitignore`, landet also **nie** auf GitHub.

```
topos/
└── <Gebiet>/
    └── <Sektor>/
        ├── wand.jpg        ← euer Wandfoto (bei mehreren: wand-links.jpg, wand-rechts.jpg)
        ├── fuehrer.jpg     ← Seite aus dem Kletterführer (mehrere Seiten: fuehrer-1.jpg, …)
        └── notiz.txt       ← optional: Quelle (Führer, Auflage, Seite), Besonderheiten
```

Beispiel: `topos/Traunstein/Westwand/wand.jpg`

## 3. Claude Bescheid geben (ihr)

In Claude Code zum Beispiel:

> Neues Topo: topos/Traunstein/Westwand – bitte Routen aus fuehrer.jpg übernehmen und Linien auf wand.jpg zeichnen.

## 4. Was Claude macht

1. Liest die Routen aus dem Führer-Topo ab: Name, Grad (französisch), Länge, Reihenfolge.
2. Legt ein Raster über beide Bilder (`grid.py`) und gleicht markante Punkte ab (Kanten, Risse,
   Bänder, Bäume, Haken), um jede Route auf eurem Foto zu finden.
3. Schreibt `topo.json` mit den Punkten jeder Linie (Einstieg → Umlenker). Die Linie wird
   **nicht 1:1 vom Führer abgepaust**, sondern als eigene, grobe Skizze gezeichnet, die fast gleich
   verläuft: ein paar Punkte entlang der Kletterlinie, geglättet. So bleibt es unser eigenes Topo.
4. Zeichnet die Vorschau (`preview.jpg`) und kontrolliert sie selbst; bei Bedarf mit Detail-Raster
   (`--zoom`) nachbessern.
5. Zeigt euch die Vorschau und fragt nach, wo etwas unklar ist (z. B. zwei Routen teilen sich den Einstieg).

## 5. Prüfen (ihr)

`preview.jpg` im Sektor-Ordner öffnen. Stimmen Einstiege, Verlauf und Umlenker? Am besten von
jemandem, der die Wand geklettert ist. Korrekturen einfach sagen („Route 3 endet weiter links").

> Die Linien sind eine **Orientierung**, keine Sicherheitsangabe. Im Zweifel lieber nachfragen als raten.

## 6. Import (Claude oder ihr)

Einmalig: `pip install -r tools/topo/requirements.txt`

```bash
# Erst prüfen, ändert nichts
python tools/topo/import_topo.py topos/Traunstein/Westwand/topo.json --dry-run

# Lokal (Backend läuft auf http://localhost:5004)
python tools/topo/import_topo.py topos/Traunstein/Westwand/topo.json

# Live auf dem Oracle-Server (über die Frontend-Adresse, nginx leitet /api weiter)
python tools/topo/import_topo.py topos/Traunstein/Westwand/topo.json --api https://climbconnect.duckdns.org
```

Das Skript fragt nach Admin-E-Mail und Passwort (oder liest `CLIMB_ADMIN_EMAIL` /
`CLIMB_ADMIN_PASSWORD`) und speichert sie **nirgends**. Es legt Gebiet, Sektor und Routen an, wenn sie
fehlen (Suche per Namen), aktualisiert geänderte Angaben, lädt das Wandfoto verkleinert und ohne
GPS-Daten hoch und speichert die Linien. Ein zweiter Lauf legt nichts doppelt an.

## 7. Nachbessern im Admin-Bereich (#308)

Admin → Reiter **Topos**: Gebiet und Sektor wählen, dann

- **Wandfotos** hochladen, umbenennen, sortieren (← →) und löschen
- **Route anklicken** → ihre Linie erscheint mit Punkten: Punkt **ziehen** zum Verschieben,
  **Doppelklick** zum Entfernen, **Klick aufs Foto** hängt einen Punkt an
- **„Neue Route zeichnen“**: erst die Linie klicken, dann Name und Grad eintragen – so geht ein
  ganzer Sektor in einem Durchgang
- **„Punkte als JSON einfügen“**: Punkte aus `topo.json` einfügen, auf dem Foto prüfen, speichern

Die anderen Linien bleiben blass im Hintergrund sichtbar. Für kleine Korrekturen am Fels braucht
es also weder Terminal noch Claude.

---

## Format `topo.json`

Vollständiges Beispiel: [`tools/topo/beispiel/topo.json`](../tools/topo/beispiel/topo.json)

| Feld | Bedeutung |
|---|---|
| `area` | Gebiet: `name` (Pflicht), `location`, `description`, `latitude`, `longitude`, `developedBy` (Erschließer, #318 – wird nur ergänzt, nie überschrieben) |
| `sector` | Sektor: `name` (Pflicht), `description`, `orientation` (Blickrichtung der Wand für die Sonnenzeiten, #323: Grad 0–359 oder `N`, `NO`, `O`, `SO`, `S`, `SW`, `W`, `NW` – wird nur ergänzt, nie überschrieben) |
| `photo` | Wandfoto, relativ zur topo.json |
| `title` | Titel des Wandfotos in der App, z. B. „linker Teil" |
| `source` | Quelle (Führer, Seite) – nur zur Dokumentation |
| `routes[]` | `name`, `grade` (französisch, z. B. `6a+`), `lengthMeters`, `style`, `description`, `points` |
| `points` | Linie als `[[x, y], …]`, Werte 0–1 relativ zum Foto (0,0 = links oben). Erster Punkt Einstieg, letzter Umlenker, 2–100 Punkte. Ohne `points` wird nur die Route angelegt. |
| `imported` | schreibt das Import-Skript selbst (Ids pro Server) – nicht von Hand ändern |

## Werkzeuge

| Skript | Zweck |
|---|---|
| `tools/topo/grid.py <bild> [--step 0.05] [--zoom x0 y0 x1 y1]` | Raster mit Koordinaten über ein Bild legen |
| `tools/topo/preview.py <topo.json> [--grid]` | Linien im App-Stil auf das Wandfoto zeichnen |
| `tools/topo/import_topo.py <topo.json> [--api URL] [--dry-run]` | In die App einspielen |
| `tools/topo/import_areas.py <areas.json> [--api URL] [--dry-run]` | Platzhalter-Gebiete anlegen bzw. ergänzen |

Darstellung in der Vorschau (Vorlage für #307), entschieden am 03.12.2026:

- **Linie:** grob skizziert und geglättet, nicht 1:1 aus dem Führer; weißer Rand, Farbe nach
  Schwierigkeit (bis 5c grün, 6er orange, ab 7a rot)
- **Start (Einstieg):** extra markiert, gefüllte Plakette mit dem **Grad**, darunter die Nummer
  (von links nach rechts)
- **Top (Umlenker):** extra markiert, Ring am Endpunkt und daneben eine helle Plakette mit dem
  **Grad**; Start und Top sind dadurch auf einen Blick unterscheidbar
- Kein Routenname im Topo, der Community-Grad steht in der App grau neben dem Grad am Start
