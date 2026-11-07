#!/usr/bin/env bash
# Start the CyberQuest laboratory with loopback/hotspot-only port publishing.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"
BIND_IP="${LAB_BIND_IP:-127.0.0.1}"

if [[ "$BIND_IP" == "0.0.0.0" || "$BIND_IP" == "::" ]]; then
  echo "error: refusing unspecified bind address $BIND_IP" >&2
  exit 1
fi

python3 - "$BIND_IP" <<'PY'
import ipaddress
import sys

try:
    ip = ipaddress.ip_address(sys.argv[1])
except ValueError:
    sys.exit(f"error: invalid LAB_BIND_IP: {sys.argv[1]}")

if ip.is_unspecified:
    sys.exit("error: refusing unspecified LAB_BIND_IP (0.0.0.0/::)")
if not (ip.is_loopback or ip.is_private):
    sys.exit(f"error: refusing non-private LAB_BIND_IP: {ip}")
PY

if [[ "$BIND_IP" != "127.0.0.1" ]]; then
  WIFI_LIST="$(nmcli -t -f ACTIVE,SSID dev wifi 2>/dev/null || true)"
  SSID="$(awk -F: '$1=="yes"{print $2; found=1} END{if(!found) print ""}' <<<"$WIFI_LIST")"
  TEAM_NAME="${CYBERQUEST_TEAM_NAME:-devspark}"
  EXPECTED_SSID="RSH-${TEAM_NAME}"
  # Exact team SSID, no trimming: trailing spaces and unrelated names are rejected.
  if [[ "$SSID" != "$EXPECTED_SSID" ]]; then
    echo "error: refusing non-loopback bind: active Wi-Fi SSID is '${SSID:-none}', expected exactly '${EXPECTED_SSID}'." >&2
    echo "Create it with: CYBERQUEST_TEAM_NAME='${TEAM_NAME}' ./scripts/hotspot.sh <wifi-interface>" >&2
    exit 1
  fi
  if [[ "${CYBERQUEST_LAB_CONFIRM:-0}" != "1" ]]; then
    echo "error: set CYBERQUEST_LAB_CONFIRM=1 to publish the lab on the '${EXPECTED_SSID}' hotspot." >&2
    exit 1
  fi
fi

for name in cyberquest-redis cyberquest-mqtt cyberquest-nginx; do
  if docker inspect "$name" >/dev/null 2>&1; then
    project="$(docker inspect -f '{{ index .Config.Labels "com.docker.compose.project" }}' "$name" 2>/dev/null || true)"
    if [[ "$project" != "cyberquest-lab" ]]; then
      cat >&2 <<EOF
error: container '$name' exists outside the cyberquest-lab Compose project.
Remove only the old ad-hoc lab containers first:
  docker stop cyberquest-redis cyberquest-mqtt cyberquest-nginx
  docker rm cyberquest-redis cyberquest-mqtt cyberquest-nginx
Unrelated containers must not be touched.
EOF
      exit 1
    fi
  fi
done

if ! docker compose version >/dev/null 2>&1; then
  echo "error: docker compose is not available" >&2
  exit 1
fi

echo "Starting CyberQuest lab (bind=${BIND_IP})..."
( cd "$LAB_DIR" && LAB_BIND_IP="$BIND_IP" docker compose up -d --build )
echo
( cd "$LAB_DIR" && docker compose ps )
echo
echo "Manual checks:"
echo "  curl -s http://${BIND_IP}:8081/ | grep -i '<title>'"
echo "  nc -w2 ${BIND_IP} 21"
echo "  nc -w2 ${BIND_IP} 2323"
echo "  nmap -sV -p 21,2222,1883,6379,8081 ${BIND_IP}"
