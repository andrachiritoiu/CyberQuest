#!/usr/bin/env bash
# A7 remediation: disable only vulnerable banner listeners; keep the device alive.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"

for name in cyberquest-nginx cyberquest-banners; do
  if ! docker inspect "$name" >/dev/null 2>&1; then
    echo "error: $name is missing; run ./scripts/lab-up.sh first" >&2
    exit 1
  fi
done

# Recreate banners with FTP/Telnet/UPnP disabled and the safe HTTP listener active.
( cd "$LAB_DIR" && BANNERS_FTP_ENABLED=0 BANNERS_TELNET_ENABLED=0 \
    BANNERS_UPNP_ENABLED=0 BANNERS_SAFE_HTTP_ENABLED=1 \
    docker compose up -d --build --force-recreate banners )
( cd "$LAB_DIR" && NGINX_INDEX_FILE=./nginx/status.html \
    docker compose up -d --force-recreate nginx )

RUNNING="$(docker inspect -f '{{.State.Running}}' cyberquest-banners)"
IP="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' cyberquest-banners)"
if [[ "$RUNNING" != "true" || "$IP" != "172.28.0.15" ]]; then
  echo "error: banners must stay running at 172.28.0.15 (running=$RUNNING ip=$IP)" >&2
  exit 1
fi

for _ in $(seq 1 20); do
  if curl -fsS --max-time 1 http://172.28.0.15:8080/ 2>/dev/null | grep -qi 'CyberQuest Status'; then
    break
  fi
  sleep 0.25
done
if ! curl -fsS --max-time 2 http://172.28.0.15:8080/ | grep -qi 'CyberQuest Status'; then
  echo "error: safe HTTP/8080 listener is not responding on 172.28.0.15" >&2
  exit 1
fi
if timeout 1 nc -z 172.28.0.15 21 2>/dev/null || timeout 1 nc -z 172.28.0.15 2323 2>/dev/null; then
  echo "error: FTP or Telnet listener is still open on 172.28.0.15" >&2
  exit 1
fi

echo "Remediated: banners running at 172.28.0.15; FTP/Telnet/UPnP disabled; safe HTTP/8080 active."
