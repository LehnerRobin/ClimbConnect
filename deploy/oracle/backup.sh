#!/usr/bin/env bash
# Sicherung von Datenbank und Bildern auf dem Oracle-Server.
#   bash backup.sh          → ~/backups/climbconnect-DATUM.tar.gz (täglicher Cronjob, letzte 14 bleiben)
#   bash backup.sh deploy   → ~/backups/vor-deploy/climbconnect-DATUM-UHRZEIT.tar.gz (vor jedem Deploy, letzte 10 bleiben)
# Getrennte Ordner, damit Deploy-Backups die Tagessicherungen weder überschreiben noch verdrängen (#564).
# Vom PC abholen: scp -i ~/.ssh/climbconnect_oracle ubuntu@<IP>:backups/*.tar.gz .
set -euo pipefail

if [[ "${1:-}" == "deploy" ]]; then
  DIR="$HOME/backups/vor-deploy"
  STAMP=$(date +%Y-%m-%d-%H%M%S)
  KEEP=10
else
  DIR="$HOME/backups"
  STAMP=$(date +%Y-%m-%d)
  KEEP=14
fi

mkdir -p "$DIR"
sudo docker run --rm \
  -v climbconnect_climbconnect-data:/data:ro \
  -v climbconnect_climbconnect-uploads:/uploads:ro \
  -v "$DIR":/backup \
  alpine tar czf "/backup/climbconnect-$STAMP.tar.gz" /data /uploads
ls -1t "$DIR"/climbconnect-*.tar.gz | tail -n +$((KEEP + 1)) | xargs -r rm --
echo "Backup: $DIR/climbconnect-$STAMP.tar.gz"
