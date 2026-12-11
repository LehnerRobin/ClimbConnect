"""
Platzhalter-Gebiete anlegen (#315).

Liest eine Liste von Gebieten (areas.json) und legt jedes Gebiet an, das es noch nicht gibt –
ohne Sektoren und Routen. Die App zeigt dann „Routen werden gerade eingepflegt“; die Routen
kommen später pro Sektor mit import_topo.py. Vorhandene Gebiete (gleicher Name) werden nur
ergänzt: leere Felder werden aus areas.json befüllt, nichts wird überschrieben.

Format areas.json:
    [
      {"name": "Traunstein", "location": "Gmunden, OÖ", "latitude": 47.87, "longitude": 13.83,
       "description": "Kurzbeschreibung"},
      ...
    ]

Aufruf:
    python tools/topo/import_areas.py topos/areas.json --dry-run
    python tools/topo/import_areas.py topos/areas.json --api https://climbconnect.duckdns.org
"""

from __future__ import annotations

import argparse
import getpass
import json
import os
import sys
from pathlib import Path

import topo_common  # noqa: F401  (UTF-8-Ausgabe in der Windows-Konsole)
from import_topo import Api, area_body, same

FIELDS = ("name", "location", "description", "latitude", "longitude", "developedBy")


def validate(areas: object) -> list[str]:
    """Prüft die Liste, bevor etwas an die API geht."""
    if not isinstance(areas, list) or not areas:
        return ["areas.json muss eine nicht leere Liste sein"]
    errors, names = [], set()
    for i, area in enumerate(areas, start=1):
        name = (area.get("name") or "").strip() if isinstance(area, dict) else ""
        if not name:
            errors.append(f"Eintrag {i}: name fehlt")
            continue
        if name.casefold() in names:
            errors.append(f"{name}: doppelt")
        names.add(name.casefold())
        lat, lon = area.get("latitude"), area.get("longitude")
        if (lat is None) != (lon is None):
            errors.append(f"{name}: latitude und longitude nur gemeinsam angeben")
        elif lat is not None and not (-90 <= lat <= 90 and -180 <= lon <= 180):
            errors.append(f"{name}: Koordinaten ungültig")
    return errors


def all_areas(api: Api) -> list[dict]:
    """Alle Gebiete über alle Seiten der Liste."""
    result, page = [], 1
    while True:
        data = api.get(f"/api/areas?page={page}&pageSize=100")
        result.extend(data["items"])
        if page * data["pageSize"] >= data["total"]:
            return result
        page += 1


def main() -> None:
    parser = argparse.ArgumentParser(description="Platzhalter-Gebiete aus areas.json anlegen.")
    parser.add_argument("file", type=Path, help="Pfad zur areas.json")
    parser.add_argument("--api", default="http://localhost:5004", help="Backend-URL (Standard: lokal)")
    parser.add_argument("--dry-run", action="store_true", help="nur prüfen, nichts ändern")
    args = parser.parse_args()

    with args.file.open(encoding="utf-8") as f:
        areas = json.load(f)
    errors = validate(areas)
    if errors:
        print("areas.json hat Fehler:")
        for e in errors:
            print(f"  - {e}")
        sys.exit(1)

    print(f"{len(areas)} Gebiete in {args.file}")
    if args.dry_run:
        for a in areas:
            print(f"  · {a['name']}")
        print("Prüfung ok – nichts geändert (--dry-run).")
        return

    api = Api(args.api)
    api.login(os.environ.get("CLIMB_ADMIN_EMAIL") or input("Admin-E-Mail: "),
              os.environ.get("CLIMB_ADMIN_PASSWORD") or getpass.getpass("Admin-Passwort: "))

    existing = all_areas(api)
    created = completed = 0
    for area in areas:
        body = {k: area.get(k) for k in FIELDS}
        body["name"] = body["name"].strip()
        match = next((e for e in existing if same(e["name"], body["name"])), None)

        if match is None:
            api.post("/api/areas", body)
            created += 1
            print(f"  + {body['name']}")
            continue

        # Nur leere Felder ergänzen – was im Admin-Bereich gepflegt wurde, bleibt.
        # Basis ist das vollständige Gebiet: PUT ersetzt alles, sonst gingen Zustieg,
        # Sperre, Erschließer usw. verloren.
        full = api.get(f"/api/areas/{match['id']}")
        merged = area_body(full)
        for k in FIELDS:
            if full.get(k) in (None, ""):
                merged[k] = body.get(k)
        if any(merged[k] != full.get(k) for k in FIELDS):
            api.put(f"/api/areas/{match['id']}", merged)
            completed += 1
            print(f"  ~ {body['name']} ergänzt")
        else:
            print(f"  = {body['name']} vorhanden")

    print(f"Fertig: {created} angelegt, {completed} ergänzt.")


if __name__ == "__main__":
    main()
