#!/usr/bin/env bash
# Einmalige Einrichtung des Oracle-Servers (Ubuntu 24.04, als Benutzer "ubuntu" ausführen).
# Installiert Docker, öffnet die Ubuntu-Firewall für 80/443, holt das Repo und startet die App.
# Vorher: .env im Repo-Ordner anlegen (siehe docs/DEPLOYMENT.md) – das Skript bricht sonst ab.
set -euo pipefail

REPO_DIR="$HOME/ClimbConnect"

# 1) Docker installieren (offizielles Skript von Docker)
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

# 2) Oracle-Ubuntu-Images blockieren per iptables alles außer SSH – 80/443 freigeben.
#    Die Regeln müssen VOR der REJECT-Regel stehen, sonst greifen sie nie. Deshalb an der
#    Stelle der SSH-Regel einfügen (deren Position variiert je nach Image).
SSH_LINE=$(sudo iptables -L INPUT --line-numbers -n | awk '/dpt:22/ {print $1; exit}')
for port in 443 80; do
  sudo iptables -C INPUT -m state --state NEW -p tcp --dport "$port" -j ACCEPT 2>/dev/null     || sudo iptables -I INPUT "${SSH_LINE:-4}" -m state --state NEW -p tcp --dport "$port" -j ACCEPT
done
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent
sudo netfilter-persistent save

# 3) 2 GB Auslagerungsspeicher (hilft beim Bauen der Images)
if [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
  sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

# 4) Repo holen bzw. aktualisieren
if [ ! -d "$REPO_DIR" ]; then
  git clone https://github.com/LehnerRobin/ClimbConnect.git "$REPO_DIR"
fi
cd "$REPO_DIR" && git pull

# 5) App starten
test -f .env || { echo ".env fehlt in $REPO_DIR (JWT_KEY, SEED_ADMIN_PASSWORD, DOMAIN)"; exit 1; }
sudo docker compose -f docker-compose.yml -f deploy/oracle/docker-compose.oracle.yml up -d --build
