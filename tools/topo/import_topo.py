"""
Topo in die App einspielen (#313).

Liest eine topo.json und legt über die normale API an, was fehlt:
Gebiet → Sektor → Routen (per Namen gefunden oder neu angelegt, Angaben werden aktualisiert),
lädt das Wandfoto hoch (verkleinert, ohne GPS-Daten – wie im Browser, #235),
legt das Wandfoto als Topo an und speichert die Linie jeder Route.

Wiederholbar: Die Ids werden pro Server in topo.json unter "imported" gemerkt. Ein zweiter
Lauf lädt das Foto nicht erneut hoch, sondern aktualisiert nur Routen und Linien.

Zugangsdaten (Admin) kommen aus den Umgebungsvariablen CLIMB_ADMIN_EMAIL und
CLIMB_ADMIN_PASSWORD oder werden abgefragt – sie werden nirgends gespeichert.

Aufruf:
    python tools/topo/import_topo.py topos/gebiet/sektor/topo.json --dry-run
    python tools/topo/import_topo.py topos/gebiet/sektor/topo.json --api http://localhost:5004
    python tools/topo/import_topo.py topos/gebiet/sektor/topo.json --api https://climbconnect.duckdns.org
"""

from __future__ import annotations

import argparse
import getpass
import io
import os
import sys
from pathlib import Path

import requests

from topo_common import MAX_IMAGE_SIDE, load_photo, load_topo, photo_path, save_topo, validate_points


class Api:
    """Kleiner Client für die ClimbConnect-API mit Admin-Token."""

    def __init__(self, base_url: str):
        self.base = base_url.rstrip("/")
        self.session = requests.Session()

    def login(self, email: str, password: str) -> None:
        r = self.session.post(f"{self.base}/api/auth/login", json={"email": email, "password": password}, timeout=30)
        if r.status_code != 200:
            sys.exit(f"Login fehlgeschlagen ({r.status_code}): {r.text}")
        self.session.headers["Authorization"] = f"Bearer {r.json()['token']}"

    def request(self, method: str, path: str, **kwargs) -> requests.Response:
        r = self.session.request(method, f"{self.base}{path}", timeout=60, **kwargs)
        if r.status_code >= 400:
            sys.exit(f"{method} {path} → {r.status_code}: {r.text}")
        return r

    def get(self, path: str):
        return self.request("GET", path).json()

    def post(self, path: str, body: dict):
        return self.request("POST", path, json=body).json()

    def put(self, path: str, body: dict):
        return self.request("PUT", path, json=body)


def same(a: str | None, b: str | None) -> bool:
    """Namen ohne Groß-/Kleinschreibung und Leerzeichen am Rand vergleichen."""
    return (a or "").strip().casefold() == (b or "").strip().casefold()


# Himmelsrichtungen für sector.orientation (#323) – Blickrichtung der Wand in Grad
COMPASS = {"N": 0, "NO": 45, "O": 90, "SO": 135, "S": 180, "SW": 225, "W": 270, "NW": 315,
           "NE": 45, "E": 90, "SE": 135}


def orientation_degrees(value: object) -> int | None:
    """sector.orientation als Grad (0–359): Zahl oder Himmelsrichtung wie "SO". None = nicht angegeben."""
    if value is None or value == "":
        return None
    if isinstance(value, str) and value.strip().upper() in COMPASS:
        return COMPASS[value.strip().upper()]
    if isinstance(value, (int, float)) and not isinstance(value, bool) and 0 <= value < 360:
        return int(value)
    raise ValueError(f"sector.orientation ungültig: {value!r} (0–359 oder N, NO, O, SO, S, SW, W, NW)")


def validate(topo: dict, topo_file: Path, grades: set[str] | None) -> list[str]:
    """Prüft die topo.json vollständig, bevor irgendetwas an die API geht."""
    errors = []
    for key in ("area", "sector", "photo", "routes"):
        if key not in topo:
            errors.append(f"Feld '{key}' fehlt")
    if errors:
        return errors
    if not topo["area"].get("name"):
        errors.append("area.name fehlt")
    if not topo["sector"].get("name"):
        errors.append("sector.name fehlt")
    try:
        orientation_degrees(topo["sector"].get("orientation"))
    except ValueError as e:
        errors.append(str(e))
    if not photo_path(topo_file, topo).exists():
        errors.append(f"Wandfoto nicht gefunden: {photo_path(topo_file, topo)}")

    names = set()
    for i, route in enumerate(topo["routes"], start=1):
        label = route.get("name") or f"Route {i}"
        if not route.get("name"):
            errors.append(f"Route {i}: name fehlt")
        if label.casefold() in names:
            errors.append(f"{label}: Name doppelt")
        names.add(label.casefold())
        grade = (route.get("grade") or "").strip().lower()
        if grades is not None and grade and grade not in grades:
            errors.append(f"{label}: unbekannter Grad '{route.get('grade')}' (französische Skala, z. B. 6a+)")
        if route.get("points") is not None and (err := validate_points(route["points"])):
            errors.append(f"{label}: {err}")
    return errors


# Alle Felder, die PUT /api/areas/{id} erwartet. Ein PUT ersetzt das ganze Gebiet –
# fehlende Felder würden gelöscht, deshalb immer alle mitschicken.
AREA_FIELDS = ("name", "location", "description", "imageUrl", "latitude", "longitude",
               "approach", "parking", "orientation", "rock",
               "closureReason", "closedFrom", "closedUntil", "developedBy")


def area_body(area: dict) -> dict:
    """PUT-Body aus einem vollständigen Gebiet (GET /api/areas/{id})."""
    return {k: area.get(k) for k in AREA_FIELDS}


def fill_developed_by(api: Api, area_id: int, developed_by: str | None) -> None:
    """Erschließer (#318) ergänzen – nur wenn das Gebiet noch keine Angabe hat, nie überschreiben."""
    if not developed_by:
        return
    current = api.get(f"/api/areas/{area_id}")
    if current.get("developedBy"):
        return
    body = area_body(current)
    body["developedBy"] = developed_by
    api.put(f"/api/areas/{area_id}", body)
    print(f"  ~ Erschließer ergänzt: {developed_by}")


def find_or_create_area(api: Api, area: dict) -> int:
    """Sucht das Gebiet per Namen (alle Seiten der Liste), legt es sonst an."""
    page = 1
    while True:
        data = api.get(f"/api/areas?search={requests.utils.quote(area['name'])}&page={page}&pageSize=100")
        for a in data["items"]:
            if same(a["name"], area["name"]):
                fill_developed_by(api, a["id"], area.get("developedBy"))
                return a["id"]
        if page * data["pageSize"] >= data["total"]:
            break
        page += 1
    body = {k: area.get(k) for k in ("name", "location", "description", "latitude", "longitude", "developedBy")}
    created = api.post("/api/areas", body)
    print(f"  + Gebiet angelegt: {area['name']} (Id {created['id']})")
    return created["id"]


def find_or_create_sector(api: Api, area_id: int, sector: dict) -> int:
    orientation = orientation_degrees(sector.get("orientation"))
    for s in api.get(f"/api/areas/{area_id}/sectors"):
        if same(s["name"], sector["name"]):
            # Ausrichtung (#323) nur ergänzen, wenn noch keine eingetragen ist – nie überschreiben
            if orientation is not None and s.get("orientationDegrees") is None:
                api.put(f"/api/sectors/{s['id']}", {"name": s["name"], "description": s.get("description"),
                                                    "orientationDegrees": orientation})
                print(f"  ~ Ausrichtung ergänzt: {orientation}°")
            return s["id"]
    created = api.post(f"/api/areas/{area_id}/sectors", {"name": sector["name"], "description": sector.get("description"),
                                                         "orientationDegrees": orientation})
    print(f"  + Sektor angelegt: {sector['name']} (Id {created['id']})")
    return created["id"]


def route_body(route: dict) -> dict:
    """Felder für RouteCreateDto/RouteUpdateDto."""
    return {
        "name": route["name"].strip(),
        "grade": (route.get("grade") or "").strip().lower() or None,
        "lengthMeters": route.get("lengthMeters"),
        "style": route.get("style"),
        "description": route.get("description"),
    }


def sync_route(api: Api, sector_id: int, existing: list[dict], route: dict) -> int:
    """Legt die Route an oder aktualisiert Grad, Länge, Stil und Beschreibung."""
    body = route_body(route)
    match = next((r for r in existing if same(r["name"], route["name"])), None)
    if match is None:
        created = api.post(f"/api/sectors/{sector_id}/routes", body)
        print(f"  + Route angelegt: {body['name']} {body['grade'] or ''}")
        return created["id"]

    changed = any(match.get(k) != body[k] for k in ("grade", "lengthMeters", "style", "description"))
    if changed:
        api.put(f"/api/routes/{match['id']}", body)
        print(f"  ~ Route aktualisiert: {body['name']}")
    return match["id"]


def upload_photo(api: Api, path: Path) -> str:
    """Verkleinert das Foto, entfernt dabei alle Metadaten (GPS) und lädt es hoch."""
    image = load_photo(path, max_side=MAX_IMAGE_SIDE)
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=85)   # ohne exif= → keine Metadaten
    buffer.seek(0)
    r = api.request("POST", "/api/upload", files={"file": (path.stem + ".jpg", buffer, "image/jpeg")})
    return r.json()["url"]


def main() -> None:
    parser = argparse.ArgumentParser(description="topo.json in ClimbConnect einspielen.")
    parser.add_argument("topo", type=Path, help="Pfad zur topo.json")
    parser.add_argument("--api", default="http://localhost:5004", help="Backend-URL (Standard: lokal)")
    parser.add_argument("--dry-run", action="store_true", help="nur prüfen, nichts ändern")
    args = parser.parse_args()

    topo = load_topo(args.topo)
    api = Api(args.api)

    # Grad-Tabelle vom Server – so prüfen wir genau wie das Backend
    grades = None
    try:
        grades = {g["french"].lower() for g in requests.get(f"{api.base}/api/grades", timeout=15).json()}
    except (requests.RequestException, ValueError, KeyError):
        print("Hinweis: Grad-Tabelle nicht erreichbar, Grade werden erst beim Import geprüft.")

    errors = validate(topo, args.topo, grades)
    if errors:
        print("topo.json hat Fehler:")
        for e in errors:
            print(f"  - {e}")
        sys.exit(1)

    with_line = [r for r in topo["routes"] if r.get("points")]
    print(f"{topo['area']['name']} › {topo['sector']['name']}: {len(topo['routes'])} Routen, {len(with_line)} mit Linie")
    if args.dry_run:
        print("Prüfung ok – nichts geändert (--dry-run).")
        return

    email = os.environ.get("CLIMB_ADMIN_EMAIL") or input("Admin-E-Mail: ")
    password = os.environ.get("CLIMB_ADMIN_PASSWORD") or getpass.getpass("Admin-Passwort: ")
    api.login(email, password)

    area_id = find_or_create_area(api, topo["area"])
    sector_id = find_or_create_sector(api, area_id, topo["sector"])

    # Wandfoto nur beim ersten Import pro Server hochladen
    imported = topo.setdefault("imported", {})
    state = imported.setdefault(api.base, {})
    topos = api.get(f"/api/sectors/{sector_id}/topos")
    topo_id = state.get("topoImageId")
    if topo_id not in {t["id"] for t in topos}:
        url = upload_photo(api, photo_path(args.topo, topo))
        created = api.post(f"/api/sectors/{sector_id}/topos", {"imageUrl": url, "title": topo.get("title")})
        topo_id = created["id"]
        print(f"  + Wandfoto hochgeladen (Topo-Id {topo_id})")
    elif topo.get("title"):
        current = next(t for t in topos if t["id"] == topo_id)
        if current.get("title") != topo["title"]:
            api.put(f"/api/topos/{topo_id}", {"title": topo["title"], "sortOrder": current["sortOrder"]})

    existing = api.get(f"/api/sectors/{sector_id}/routes")
    for route in topo["routes"]:
        route_id = sync_route(api, sector_id, existing, route)
        if route.get("points"):
            api.put(f"/api/routes/{route_id}/topo-line", {"topoImageId": topo_id, "points": route["points"]})

    state.update({"areaId": area_id, "sectorId": sector_id, "topoImageId": topo_id})
    save_topo(args.topo, topo)
    print(f"Fertig: {len(with_line)} Linien gespeichert. Ids in {args.topo} gemerkt.")


if __name__ == "__main__":
    main()
