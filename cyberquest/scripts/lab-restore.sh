#!/usr/bin/env bash
# A7 restore: re-enable vulnerable listeners and restore the original nginx page.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"

( cd "$LAB_DIR" && BANNERS_FTP_ENABLED=1 BANNERS_TELNET_ENABLED=1 \
    BANNERS_UPNP_ENABLED=1 BANNERS_SAFE_HTTP_ENABLED=0 \
    docker compose up -d --build --force-recreate banners )
( cd "$LAB_DIR" && NGINX_INDEX_FILE=./nginx/index.html \
    docker compose up -d --force-recreate nginx )

RUNNING="$(docker inspect -f '{{.State.Running}}' cyberquest-banners)"
IP="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' cyberquest-banners)"
if [[ "$RUNNING" != "true" || "$IP" != "172.28.0.15" ]]; then
  echo "error: banners must stay running at 172.28.0.15 (running=$RUNNING ip=$IP)" >&2
  exit 1
fi

for _ in $(seq 1 20); do
  if nc -z 172.28.0.15 21 2>/dev/null && nc -z 172.28.0.15 2323 2>/dev/null; then
    break
  fi
  sleep 0.25
done
if ! nc -z 172.28.0.15 21 2>/dev/null || ! nc -z 172.28.0.15 2323 2>/dev/null; then
  echo "error: FTP/Telnet listeners did not come back on 172.28.0.15" >&2
  exit 1
fi

echo "Restored: banners running at 172.28.0.15 with FTP/Telnet/UPnP; nginx Admin Login restored."
