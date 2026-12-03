"""
Gemeinsame Hilfen für die Topo-Werkzeuge (#313).

Die Werkzeuge sind nicht Teil der App, sondern helfen beim Einpflegen:
Wandfoto + Topo aus dem Kletterführer → topo.json (Linien als Punkte 0–1) → Import in die App.
Benötigt Pillow (Bilder), pillow-heif (iPhone-Fotos im HEIC-Format) und für den Import requests.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageFont, ImageOps

# Umlaute auch in der Windows-Konsole richtig ausgeben
for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, "reconfigure"):
        stream.reconfigure(encoding="utf-8")

# iPhone-Fotos (HEIC/HEIF) öffnen können – das iPhone speichert standardmäßig so.
# Ohne pillow-heif funktioniert alles andere weiter, nur HEIC nicht (siehe load_photo).
try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
    HEIC_SUPPORT = True
except ImportError:
    HEIC_SUPPORT = False

# Gleiche Grenze wie im Frontend (#235): lange Seite höchstens 2000 px
MAX_IMAGE_SIDE = 2000


def load_photo(path: Path, max_side: int | None = None) -> Image.Image:
    """
    Öffnet ein Foto und dreht es so, wie das Handy es aufgenommen hat (EXIF-Ausrichtung).
    Ohne das läge ein Hochformat-Foto seitlich und die Punkte würden nicht passen –
    der Browser dreht Fotos beim Anzeigen genauso.
    """
    if not HEIC_SUPPORT and path.suffix.lower() in (".heic", ".heif"):
        sys.exit(
            f"{path.name} ist ein iPhone-Foto im HEIC-Format. Einmalig installieren:\n"
            "    pip install -r tools/topo/requirements.txt\n"
            "oder am iPhone: Einstellungen → Kamera → Formate → „Maximale Kompatibilität“.")
    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    if max_side and max(image.size) > max_side:
        image.thumbnail((max_side, max_side), Image.LANCZOS)
    return image


def load_topo(path: Path) -> dict:
    """Liest eine topo.json (UTF-8)."""
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def save_topo(path: Path, data: dict) -> None:
    """Schreibt eine topo.json lesbar formatiert zurück (Umlaute bleiben lesbar)."""
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def photo_path(topo_file: Path, topo: dict) -> Path:
    """Pfad zum Wandfoto – in topo.json relativ zum Ordner der Datei angegeben."""
    return (topo_file.parent / topo["photo"]).resolve()


def font(size: int) -> ImageFont.ImageFont:
    """Eine gut lesbare Schrift; fällt auf die eingebaute Pillow-Schrift zurück."""
    for name in ("arialbd.ttf", "Arial Bold.ttf", "DejaVuSans-Bold.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default(size)


def validate_points(points: object) -> str | None:
    """
    Prüft eine Linie wie das Backend (TopoLine.Validate): 2–100 Punkte [x, y] mit Werten 0–1.
    Gibt eine Fehlermeldung oder None zurück.
    """
    if not isinstance(points, list) or len(points) < 2:
        return "mindestens 2 Punkte (Einstieg und Umlenker)"
    if len(points) > 100:
        return "höchstens 100 Punkte"
    for p in points:
        if not (isinstance(p, list) and len(p) == 2 and all(isinstance(v, (int, float)) for v in p)):
            return f"Punkt {p!r} ist kein [x, y]"
        if not all(0 <= v <= 1 for v in p):
            return f"Punkt {p!r} liegt außerhalb von 0–1"
    return None


def smooth(points: list[list[float]], samples: int = 12) -> list[tuple[float, float]]:
    """
    Glättet eine Linie mit einem Catmull-Rom-Spline durch alle Punkte – so sieht sie
    gezeichnet aus wie ein grober Strich statt wie ein Zickzack. Das Frontend (#307)
    kann denselben Ansatz verwenden.
    """
    if len(points) < 3:
        return [tuple(p) for p in points]
    pts = [points[0], *points, points[-1]]
    result: list[tuple[float, float]] = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for s in range(samples):
            t = s / samples
            t2, t3 = t * t, t * t * t
            result.append(tuple(
                0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t
                       + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
                       + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)
                for k in (0, 1)))
    result.append(tuple(points[-1]))
    return result


def grade_color(grade: str | None) -> tuple[int, int, int]:
    """Linienfarbe nach Schwierigkeit: bis 5c grün, 6a–6c+ orange, ab 7a rot, sonst grau."""
    if not grade:
        return (150, 150, 150)
    g = grade.strip().lower()
    if g[0] in "1234" or g.startswith("5"):
        return (63, 160, 92)
    if g.startswith("6"):
        return (232, 140, 40)
    return (205, 55, 45)
