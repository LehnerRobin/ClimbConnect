#!/usr/bin/env bash
# Neue Version von main auf dem Oracle-Server einspielen (Daten in den Volumes bleiben erhalten).
set -euo pipefail
cd "$HOME/ClimbConnect"
git pull
sudo docker compose -f docker-compose.yml -f deploy/oracle/docker-compose.oracle.yml up -d --build
sudo docker image prune -f
