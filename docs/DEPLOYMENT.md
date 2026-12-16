# Deployment – Oracle Cloud (Always Free)

Seit Dezember 2026 läuft ClimbConnect auf einem **Oracle-Cloud-Server (Always Free)** statt auf
Railway (Railway war nach dem Probemonat zu teuer). Lokal läuft weiterhin alles mit Docker Compose.

- **Adresse (geplant):** https://climbconnect.duckdns.org (kostenlose Domain über duckdns.org)
- **Server:** Region Germany Central (Frankfurt), VM `climbconnect`, Ampere A1 (ARM), Ubuntu 24.04
- **Netz:** VCN `climbconnect-vcn`, Security List erlaubt TCP 22, 80, 443
- **Dateien:** [`deploy/oracle/`](../deploy/oracle/)

> ⚠️ **Kosten:** Nur Ressourcen mit „Always Free-eligible“ anlegen und das Konto **nicht** auf
> „Pay As You Go“ upgraden. Nach den 30 Trial-Tagen bleibt alles Always-Free gratis.
> Oracle kann Always-Free-Server, die lange kaum ausgelastet sind, zurückfordern – deshalb tägliche Backups.

## Aufbau

```
Internet ──443/80──> Caddy (HTTPS, Let's Encrypt) ──> frontend (nginx :8080) ──/api, /uploads──> api (.NET :8080)
                                                                               SQLite + Bilder in Docker-Volumes
```

| Datei | Zweck |
|---|---|
| `docker-compose.yml` | Basis (api + frontend), auch lokal |
| `deploy/oracle/docker-compose.oracle.yml` | Ergänzung für den Server: Caddy auf 80/443, Neustart bei Absturz |
| `deploy/oracle/Caddyfile` | HTTPS-Zertifikat für `DOMAIN` und Weiterleitung ans Frontend |
| `deploy/oracle/setup.sh` | Einmalige Einrichtung (Docker, Firewall, Swap, Repo, Start) |
| `deploy/oracle/update.sh` | Neue Version von `main` einspielen |
| `deploy/oracle/deploy.sh` | Automatischer Deploy: Backup, dann `update.sh` – wird von GitHub Actions aufgerufen (#564) |
| `deploy/oracle/backup.sh` | Sicherung von Datenbank und Bildern nach `~/backups` (mit `deploy`: nach `~/backups/vor-deploy`) |
| `.github/workflows/deploy.yml` | Workflow „Deploy“: nach grüner CI auf `main` automatisch einspielen |
| `deploy/oracle/create_vm.py` | Legt die VM per API an und probiert bei „Out of capacity“ alle 3 Minuten erneut (braucht API-Schlüssel in `~/.oci/config`) |

## Einrichtung (einmalig)

1. **Oracle-Konsole:** Compute → Instances → Create instance
   - Image: Canonical Ubuntu 24.04, Shape: `VM.Standard.A1.Flex` (z. B. 2 OCPU / 12 GB)
   - Netz: `climbconnect-vcn`, public subnet, „Automatically assign public IPv4 address“ an
   - SSH-Key: Inhalt von `~/.ssh/climbconnect_oracle.pub` einfügen
   - Bei „Out of capacity“: andere Availability Domain oder später nochmal probieren
2. **DuckDNS:** auf duckdns.org anmelden, Subdomain `climbconnect` anlegen und die öffentliche IP des Servers eintragen.
3. **Auf den Server:**
   ```bash
   ssh -i ~/.ssh/climbconnect_oracle ubuntu@<ÖFFENTLICHE-IP>
   git clone https://github.com/LehnerRobin/ClimbConnect.git && cd ClimbConnect
   cp .env.example .env && nano .env   # JWT_KEY, SEED_ADMIN_PASSWORD, DOMAIN, BREVO_API_KEY, MAIL_FROM setzen
   bash deploy/oracle/setup.sh
   ```
   `JWT_KEY` zufällig erzeugen, z. B. mit `openssl rand -base64 48`. Das Admin-Passwort setzt Robin selbst.
4. **E-Mail-Versand (Brevo, #243):** Neue Konten müssen ihre E-Mail-Adresse über einen Link bestätigen.
   - Auf [brevo.com](https://www.brevo.com) ein kostenloses Konto anlegen (300 Mails/Tag)
   - **Senders, Domains & Dedicated IPs → Senders:** die Absender-Adresse hinzufügen und per Mail bestätigen → in `.env` als `MAIL_FROM`
   - **SMTP & API → API Keys → Generate a new API key** → in `.env` als `BREVO_API_KEY` (nur dort, nie ins Repo!)
   - Danach `docker compose … up -d` (bzw. `update.sh`), damit die API die Werte übernimmt
   - Ohne Schlüssel startet die App trotzdem, verschickt aber keine Mails – neue User können sich dann nicht bestätigen.
     Fehler beim Versand stehen in `docker compose logs api`.
5. **Prüfen:** `https://<DOMAIN>/api/health` muss antworten, danach mit dem Admin anmelden.

## Neue Version einspielen

**Automatisch (seit 16.12.2026, #564):** Jeder Merge auf `main` geht live, sobald die CI grün ist.
Der Workflow **Deploy** (`.github/workflows/deploy.yml`) verbindet sich per SSH mit dem Server,
macht ein Backup (`~/backups/vor-deploy/`, letzte 10) und startet `update.sh`. Danach prüft er
`/api/health`. Schlägt etwas fehl, ist der Lauf unter *Actions* rot und GitHub schickt eine Mail.
Ist die CI rot, wird nicht deployt.

- **Pausieren** (z. B. vor einer Präsentation): GitHub → *Settings → Secrets and variables →
  Actions → Variables* → `AUTO_DEPLOY` auf `off` (wieder an: `on`).
- **Von Hand auslösen** (geht auch bei `off`): *Actions → Deploy → Run workflow*.
- Jeder Deploy erscheint unter *Deployments* (Umgebung `production`).

**Ohne GitHub** (Notfall, braucht den persönlichen Schlüssel):

```bash
ssh -i ~/.ssh/climbconnect_oracle ubuntu@<IP> 'bash ClimbConnect/deploy/oracle/deploy.sh'
```

### Einrichtung des automatischen Deploys (einmalig)

1. Eigenen Schlüssel nur für GitHub erzeugen (ohne Passwort):
   `ssh-keygen -t ed25519 -N "" -C github-deploy -f climbconnect_deploy`
2. Öffentlichen Schlüssel am Server in `~/.ssh/authorized_keys` eintragen – **eingeschränkt auf
   das Deploy-Skript** (keine Shell, keine Weiterleitungen):
   ```
   command="bash /home/ubuntu/ClimbConnect/deploy/oracle/deploy.sh",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ssh-ed25519 AAAA… github-deploy
   ```
3. GitHub → *Settings → Secrets and variables → Actions*:
   - Secret `DEPLOY_SSH_KEY` = Inhalt der privaten Datei `climbconnect_deploy`
   - Secret `DEPLOY_KNOWN_HOSTS` = Ausgabe von `ssh-keyscan -t ed25519 <IP>` (Fingerabdruck des Servers)
   - Variable `DEPLOY_HOST` = IP des Servers, Variable `AUTO_DEPLOY` = `on`
4. Private Datei danach vom PC löschen – sie wird nur in GitHub gebraucht.

Datenbank und Bilder liegen in den Docker-Volumes `climbconnect_climbconnect-data` und
`climbconnect_climbconnect-uploads` und bleiben bei Updates erhalten. Migrationen laufen beim Start automatisch.

## Backups

Auf dem Server täglich um 3 Uhr (`crontab -e`):

```
0 3 * * * bash /home/ubuntu/ClimbConnect/deploy/oracle/backup.sh
```

Vom PC abholen (zusätzlich zum Download-Knopf im Admin-Bereich):

```bash
scp -i ~/.ssh/climbconnect_oracle "ubuntu@<IP>:backups/*.tar.gz" ./backups/
```

Zusätzlich legt jeder Deploy vorher ein Backup in `~/backups/vor-deploy/` an (letzte 10, mit Uhrzeit im Namen).

Wiederherstellen: Container stoppen, Archiv mit `tar xzf` in die beiden Volumes entpacken, wieder starten.

## Lokal (Docker Compose)

```bash
cp .env.example .env   # JWT_KEY und SEED_ADMIN_PASSWORD setzen
docker compose up -d --build
```

Frontend: http://localhost · Backend direkt (nur Debug): http://localhost:5004

## Überwachung (Auffangnetz, #423)

- `GET /api/health` – läuft die App?
- `GET /api/health/mail` – funktioniert der Mailversand? Antwort `ok`, `warnung` (seit 80 Tagen keine Mail → Brevo schaltet den Schlüssel nach 90 Tagen ab) oder `gestört` (HTTP 503) mit Grund-Code: `kein_schluessel`, `schluessel_abgelehnt`, `brevo_nicht_erreichbar`, `versand_fehlgeschlagen`.
- Der Workflow **Monitoring** (`.github/workflows/monitoring.yml`) prüft beides alle 6 Stunden. Bei einer Störung legt er ein Issue mit Label `störung` an – GitHub schickt dann eine Benachrichtigung. Ist alles wieder gut, schließt er das Issue selbst.
- Per Knopfdruck: GitHub → Actions → Monitoring → **Run workflow**.
- Achtung: GitHub pausiert geplante Workflows nach 60 Tagen ohne Aktivität im Repo – dann unter Actions wieder aktivieren.
- Der Brevo-Schlüssel läuft außerdem am 10.12.2027 ab → vorher in Brevo einen neuen erzeugen und in `.env` eintragen.

## Fehlersuche

| Problem | Lösung |
|---|---|
| Seite nicht erreichbar | Security List (80/443) und `sudo iptables -L INPUT` prüfen; `docker compose ps` |
| Kein HTTPS-Zertifikat | DuckDNS-IP stimmt nicht oder Port 80 blockiert – `docker compose logs caddy` |
| Bestätigungs-Mail kommt nicht an | `https://climbconnect.duckdns.org/api/health/mail` aufrufen (Grund-Code); Spam-Ordner prüfen; `docker compose logs api | grep -i brevo`; Absender in Brevo bestätigt? `BREVO_API_KEY` und `MAIL_FROM` in `.env` gesetzt? |
| Backend startet nicht | `docker compose logs api` – meist fehlt `JWT_KEY` oder `SEED_ADMIN_PASSWORD` beim ersten Start |
