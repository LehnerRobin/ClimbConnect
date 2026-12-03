"""
Raster über ein Foto legen (#313).

Erzeugt eine Kopie des Fotos mit beschriftetem Raster in relativen Koordinaten (0–1),
damit sich Positionen – Einstieg, Haken, Umlenker – genau ablesen lassen.
Die Werte entsprechen direkt den Punkten in topo.json.

Aufruf:
    python tools/topo/grid.py topos/gebiet/sektor/wand.jpg
    python tools/topo/grid.py wand.jpg --step 0.05 --zoom 0.3 0.4 0.7 0.9
"""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw

from topo_common import font, load_photo


def draw_grid(image: Image.Image, step: float, box: tuple[float, float, float, float]) -> Image.Image:
    """
    Zeichnet das Raster. box = (x0, y0, x1, y1) ist der gezeigte Ausschnitt in 0–1;
    die Beschriftung zeigt immer die Koordinaten des ganzen Fotos.
    """
    x0, y0, x1, y1 = box
    w, h = image.size
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    label_font = font(max(12, w // 70))

    def to_px(vx: float, vy: float) -> tuple[float, float]:
        return ((vx - x0) / (x1 - x0) * w, (vy - y0) / (y1 - y0) * h)

    # Feines Raster (halber Schritt) dünn, Hauptlinien kräftig – jeweils mit dunklem Rand
    fine = step / 2
    i = 0
    while i * fine <= 1.0001:
        v = round(i * fine, 4)
        major = i % 2 == 0
        width = 3 if major else 1
        alpha = 220 if major else 110
        if x0 <= v <= x1:
            px, _ = to_px(v, 0)
            draw.line([(px, 0), (px, h)], fill=(0, 0, 0, alpha), width=width + 2)
            draw.line([(px, 0), (px, h)], fill=(255, 255, 255, alpha), width=width)
        if y0 <= v <= y1:
            _, py = to_px(0, v)
            draw.line([(0, py), (w, py)], fill=(0, 0, 0, alpha), width=width + 2)
            draw.line([(0, py), (w, py)], fill=(255, 255, 255, alpha), width=width)
        i += 1

    image = Image.alpha_composite(image.convert("RGBA"), overlay)
    draw = ImageDraw.Draw(image)

    # Beschriftung der Hauptlinien oben/links und zusätzlich in der Bildmitte
    def label(xy: tuple[float, float], text: str) -> None:
        draw.text(xy, text, font=label_font, fill=(255, 235, 0), stroke_width=3, stroke_fill=(0, 0, 0))

    i = 0
    while i * step <= 1.0001:
        v = round(i * step, 4)
        if x0 <= v <= x1:
            px, _ = to_px(v, 0)
            for py in (4, h / 2):
                label((px + 4, py), f"x{v:.2f}")
        if y0 <= v <= y1:
            _, py = to_px(0, v)
            for px in (4, w / 2):
                label((px, py + 4), f"y{v:.2f}")
        i += 1

    return image.convert("RGB")


def main() -> None:
    parser = argparse.ArgumentParser(description="Raster mit Koordinaten 0–1 über ein Foto legen.")
    parser.add_argument("image", type=Path, help="Wandfoto oder Führer-Topo")
    parser.add_argument("--step", type=float, default=0.1, help="Abstand der beschrifteten Linien (Standard 0.1)")
    parser.add_argument("--zoom", type=float, nargs=4, metavar=("X0", "Y0", "X1", "Y1"),
                        help="nur diesen Ausschnitt zeigen (Werte 0–1), z. B. für eine Detailansicht")
    parser.add_argument("--out", type=Path, help="Ausgabedatei (Standard: <name>.grid.jpg daneben)")
    args = parser.parse_args()

    photo = load_photo(args.image)
    box = tuple(args.zoom) if args.zoom else (0.0, 0.0, 1.0, 1.0)
    if args.zoom:
        w, h = photo.size
        photo = photo.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    photo.thumbnail((1600, 1600), Image.LANCZOS)

    result = draw_grid(photo, args.step, box)
    suffix = ".zoom.grid.jpg" if args.zoom else ".grid.jpg"
    out = args.out or args.image.with_name(args.image.stem + suffix)
    result.save(out, quality=88)
    print(f"Raster gespeichert: {out}")


if __name__ == "__main__":
    main()
