"""
Legt den Oracle-Server (Always Free, Ampere A1) an und versucht es so lange erneut,
bis Oracle wieder freie Kapazität hat ("Out of capacity" ist bei Free-Konten häufig).

Ohne zusätzliche Pakete: signiert die Anfragen selbst mit openssl (in Git for Windows enthalten).
Zugangsdaten kommen aus ~/.oci/config (API-Schlüssel, nie ins Repo!).

Aufruf:
    python deploy/oracle/create_vm.py            # probiert alle 3 Zonen, alle 3 Minuten
    python deploy/oracle/create_vm.py --check    # nur Verbindung testen und IDs anzeigen

Legt nur VM.Standard.A1.Flex (Always Free-eligible) an – nie etwas Kostenpflichtiges.
"""

from __future__ import annotations

import argparse
import base64
import configparser
import email.utils
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, "reconfigure"):
        stream.reconfigure(encoding="utf-8")

# Wunsch-Ausstattung: bleibt innerhalb von Always Free (max. 4 OCPU / 24 GB gesamt)
NAME = "climbconnect"
OCPUS = 2
MEMORY_GB = 12
IMAGE_NAME_PREFIX = "Canonical-Ubuntu-24.04-aarch64"   # ARM-Build von Ubuntu 24.04
VCN_NAME = "climbconnect-vcn"
SSH_PUBLIC_KEY = Path.home() / ".ssh" / "climbconnect_oracle.pub"
WAIT_SECONDS = 180


def load_config() -> dict:
    """Liest den DEFAULT-Abschnitt aus ~/.oci/config."""
    cp = configparser.ConfigParser()
    cp.read(Path.home() / ".oci" / "config", encoding="utf-8")
    return dict(cp["DEFAULT"])


class Oci:
    """Minimaler OCI-REST-Client mit HTTP-Signatur (draft-cavage, rsa-sha256)."""

    def __init__(self, cfg: dict):
        self.cfg = cfg
        self.region = cfg["region"]
        self.key_id = f"{cfg['tenancy']}/{cfg['user']}/{cfg['fingerprint']}"

    def _sign(self, text: str) -> str:
        out = subprocess.run(["openssl", "dgst", "-sha256", "-sign", self.cfg["key_file"]],
                             input=text.encode(), capture_output=True, check=True).stdout
        return base64.b64encode(out).decode()

    def request(self, method: str, service: str, path: str, body: dict | None = None):
        host = f"{service}.{self.region}.oraclecloud.com"
        data = json.dumps(body).encode() if body is not None else b""
        headers = {"date": email.utils.formatdate(usegmt=True), "host": host}
        names = ["date", "(request-target)", "host"]
        if method in ("POST", "PUT"):
            headers["content-type"] = "application/json"
            headers["content-length"] = str(len(data))
            headers["x-content-sha256"] = base64.b64encode(hashlib.sha256(data).digest()).decode()
            names += ["content-length", "content-type", "x-content-sha256"]
        lines = []
        for n in names:
            if n == "(request-target)":
                lines.append(f"(request-target): {method.lower()} {path}")
            else:
                lines.append(f"{n}: {headers[n]}")
        sig = self._sign("\n".join(lines))
        headers["authorization"] = (f'Signature version="1",keyId="{self.key_id}",algorithm="rsa-sha256",'
                                    f'headers="{" ".join(names)}",signature="{sig}"')
        req = urllib.request.Request(f"https://{host}{path}", data=data or None, method=method, headers=headers)
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read() or b"null")


def q(**params) -> str:
    return "?" + urllib.parse.urlencode(params)


def find_ids(oci: Oci) -> dict:
    """Sucht Zonen, Subnetz und Ubuntu-Image passend zu unserem Netz."""
    t = oci.cfg["tenancy"]
    ads = [a["name"] for a in oci.request("GET", "identity", "/20160918/availabilityDomains" + q(compartmentId=t))]
    vcn = next(v for v in oci.request("GET", "iaas", "/20160918/vcns" + q(compartmentId=t)) if v["displayName"] == VCN_NAME)
    subnet = next(s for s in oci.request("GET", "iaas", "/20160918/subnets" + q(compartmentId=t, vcnId=vcn["id"]))
                  if not s.get("prohibitPublicIpOnVnic"))
    images = oci.request("GET", "iaas", "/20160918/images" + q(
        compartmentId=t, operatingSystem="Canonical Ubuntu", operatingSystemVersion="24.04",
        shape="VM.Standard.A1.Flex", sortBy="TIMECREATED", sortOrder="DESC"))
    image = next(i for i in images if i["displayName"].startswith(IMAGE_NAME_PREFIX)
                 and "Minimal" not in i["displayName"])
    return {"ads": ads, "subnet": subnet["id"], "subnet_name": subnet["displayName"],
            "image": image["id"], "image_name": image["displayName"]}


def existing_instance(oci: Oci) -> dict | None:
    """Gibt eine schon laufende/startende VM mit unserem Namen zurück (kein Doppel-Anlegen)."""
    for i in oci.request("GET", "iaas", "/20160918/instances" + q(compartmentId=oci.cfg["tenancy"])):
        if i["displayName"] == NAME and i["lifecycleState"] not in ("TERMINATED", "TERMINATING"):
            return i
    return None


def launch(oci: Oci, ids: dict, ad: str) -> dict:
    body = {
        "compartmentId": oci.cfg["tenancy"],
        "availabilityDomain": ad,
        "displayName": NAME,
        "shape": "VM.Standard.A1.Flex",
        "shapeConfig": {"ocpus": OCPUS, "memoryInGBs": MEMORY_GB},
        "sourceDetails": {"sourceType": "image", "imageId": ids["image"]},
        "createVnicDetails": {"subnetId": ids["subnet"], "assignPublicIp": True},
        "metadata": {"ssh_authorized_keys": SSH_PUBLIC_KEY.read_text().strip()},
    }
    return oci.request("POST", "iaas", "/20160918/instances", body)


def public_ip(oci: Oci, instance_id: str) -> str | None:
    t = oci.cfg["tenancy"]
    for att in oci.request("GET", "iaas", "/20160918/vnicAttachments" + q(compartmentId=t, instanceId=instance_id)):
        if att.get("vnicId"):
            return oci.request("GET", "iaas", f"/20160918/vnics/{att['vnicId']}").get("publicIp")
    return None


def main() -> None:
    ap = argparse.ArgumentParser(description="Oracle-Server (Always Free) anlegen, bis Kapazität frei ist")
    ap.add_argument("--check", action="store_true", help="nur Verbindung testen")
    args = ap.parse_args()

    oci = Oci(load_config())
    ids = find_ids(oci)
    print(f"Zonen: {', '.join(ids['ads'])}\nSubnetz: {ids['subnet_name']}\nImage: {ids['image_name']}")
    if args.check:
        print("Verbindung ok.")
        return

    attempt = 0
    while True:
        inst = existing_instance(oci)
        if inst:
            print(f"VM existiert: {inst['lifecycleState']}")
            for _ in range(40):
                if inst["lifecycleState"] == "RUNNING":
                    break
                time.sleep(15)
                inst = oci.request("GET", "iaas", f"/20160918/instances/{inst['id']}")
            print(f"✅ Fertig! Status {inst['lifecycleState']}, öffentliche IP: {public_ip(oci, inst['id'])}")
            return
        attempt += 1
        for ad in ids["ads"]:
            try:
                launch(oci, ids, ad)
                print(f"[{time.strftime('%H:%M:%S')}] Versuch {attempt}: angelegt in {ad} 🎉")
                break
            except urllib.error.HTTPError as e:
                msg = json.loads(e.read() or b"{}").get("message", str(e))
                print(f"[{time.strftime('%H:%M:%S')}] Versuch {attempt}, {ad[-4:]}: {msg[:80]}")
                if e.code not in (500, 503, 429) and "capacity" not in msg.lower():
                    sys.exit(f"Abbruch – unerwarteter Fehler ({e.code}).")
        else:
            time.sleep(WAIT_SECONDS)


if __name__ == "__main__":
    main()
