#!/usr/bin/env bash
# Sicherung von Datenbank und Bildern auf dem Oracle-Server -> ~/backups/climbconnect-DATUM.tar.gz
# Gedacht für einen täglichen Cronjob; die letzten 14 Sicherungen bleiben liegen.
# Vom PC abholen: scp -i ~/.ssh/climbconnect_oracle ubuntu@<IP>:backups/*.tar.gz .
set -euo pipefail
mkdir -p "$HOME/backups"
STAMP=$(date +%Y-%m-%d)
sudo docker run --rm \
  -v climbconnect_climbconnect-data:/data:ro \
  -v climbconnect_climbconnect-uploads:/uploads:ro \
  -v "$HOME/backups":/backup \
  alpine tar czf "/backup/climbconnect-$STAMP.tar.gz" /data /uploads
ls -1t "$HOME"/backups/climbconnect-*.tar.gz | tail -n +15 | xargs -r rm --
