"""
Vorschau eines Topos (#313).

Zeichnet die Linien aus topo.json auf das Wandfoto – im Stil der App (#307):
geglättete, grob skizzierte Linie mit hellem Rand; Start (Einstieg) und Top (Umlenker)
sind beide extra markiert und tragen den Grad der Route. So lässt sich vor dem Import prüfen, ob jede Linie richtig liegt.

Aufruf:
    python tools/topo/preview.py topos/gebiet/sektor/topo.json
    python tools/topo/preview.py topos/gebiet/sektor/topo.json --grid
"""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw

from grid import draw_grid
from topo_common import font, grade_color, load_photo, load_topo, photo_path, smooth, validate_points


def render(topo: dict, photo: Image.Image, with_grid: bool = False) -> Image.Image:
    """Zeichnet alle Routen mit Linie auf das Foto und gibt das Ergebnis zurück."""
    image = draw_grid(photo, 0.1, (0, 0, 1, 1)) if with_grid else photo.copy()
    w, h = image.size
    scale = max(w, h) / 1600
    line_w = max(3, round(5 * scale))
    radius = max(12, round(20 * scale))
    label_font = font(max(12, round(20 * scale)))
    draw = ImageDraw.Draw(image)

    routes = [r for r in topo.get("routes", []) if r.get("points")]
    # Nummern wie im Backend: von links nach rechts nach dem Einstieg
    routes.sort(key=lambda r: r["points"][0][0])

    # Erst alle Linien, dann alle Marker – Marker liegen immer obenauf
    for route in routes:
        color = grade_color(route.get("grade"))
        pts = [(x * w, y * h) for x, y in smooth(route["points"])]
        draw.line(pts, fill=(255, 255, 255), width=line_w + 4, joint="curve")
        draw.line(pts, fill=color, width=line_w, joint="curve")

    for number, route in enumerate(routes, start=1):
        color = grade_color(route.get("grade"))
        (sx, sy), (ex, ey) = route["points"][0], route["points"][-1]
        sx, sy, ex, ey = sx * w, sy * h, ex * w, ey * h

        text = route.get("grade") or "?"
        tw = draw.textlength(text, font=label_font)
        pad = radius * 0.5

        # Top (Umlenker): Ring am Endpunkt, daneben eine helle Plakette mit dem Grad –
        # hell statt gefüllt, damit Start und Top auf einen Blick unterscheidbar sind
        r_end = radius * 0.7
        draw.ellipse([ex - r_end, ey - r_end, ex + r_end, ey + r_end],
                     outline=(255, 255, 255), width=line_w + 3)
        draw.ellipse([ex - r_end, ey - r_end, ex + r_end, ey + r_end], outline=color, width=line_w)
        small = radius * 0.8
        side = 1 if ex < w * 0.85 else -1          # am rechten Rand nach links ausweichen
        tx = ex + side * (r_end + pad + tw / 2 + 4)
        draw.rounded_rectangle([tx - tw / 2 - pad * 0.7, ey - small, tx + tw / 2 + pad * 0.7, ey + small],
                               radius=small, fill=(255, 255, 255), outline=color, width=3)
        draw.text((tx, ey), text, font=label_font, fill=color, anchor="mm")

        # Start (Einstieg): gefüllte Plakette mit dem Grad, darunter klein die Nummer
        box = [sx - tw / 2 - pad, sy - radius, sx + tw / 2 + pad, sy + radius]
        draw.rounded_rectangle(box, radius=radius, fill=color, outline=(255, 255, 255), width=3)
        draw.text((sx, sy), text, font=label_font, fill=(255, 255, 255), anchor="mm")
        draw.text((sx, sy + radius + 4), str(number), font=label_font, fill=(255, 255, 255),
                  anchor="mt", stroke_width=3, stroke_fill=(0, 0, 0))

    return image


def main() -> None:
    parser = argparse.ArgumentParser(description="Linien aus topo.json auf das Wandfoto zeichnen.")
    parser.add_argument("topo", type=Path, help="Pfad zur topo.json")
    parser.add_argument("--grid", action="store_true", help="zusätzlich das Koordinaten-Raster zeigen")
    parser.add_argument("--out", type=Path, help="Ausgabedatei (Standard: preview.jpg neben topo.json)")
    args = parser.parse_args()

    topo = load_topo(args.topo)
    problems = [f"{r.get('name', '?')}: {err}" for r in topo.get("routes", [])
                if r.get("points") and (err := validate_points(r["points"]))]
    for p in problems:
        print(f"Achtung – {p}")

    photo = load_photo(photo_path(args.topo, topo), max_side=1600)
    valid = {**topo, "routes": [r for r in topo.get("routes", [])
                                if r.get("points") and not validate_points(r["points"])]}
    result = render(valid, photo, args.grid)

    out = args.out or args.topo.with_name("preview.grid.jpg" if args.grid else "preview.jpg")
    result.save(out, quality=88)
    print(f"Vorschau gespeichert: {out}  ({len(valid['routes'])} Linien)")


if __name__ == "__main__":
    main()
