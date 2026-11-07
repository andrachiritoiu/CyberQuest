#!/usr/bin/env bash
# Generate the three A4 captures: all services, banners stopped, all services.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"
BIND_IP="${LAB_BIND_IP:-127.0.0.1}"
TARGET="172.28.0.11-15"

"$ROOT/scripts/lab-up.sh"

trap '( cd "$LAB_DIR" && docker compose start banners >/dev/null 2>&1 || true )' EXIT

echo
echo "=== scan_01: all lab services up ==="
"$ROOT/scripts/scan-lab.sh" "$TARGET" scan_01

echo
echo "=== scan_02: banners stopped (no Telnet/FTP/UPnP) ==="
( cd "$LAB_DIR" && docker compose stop banners )
"$ROOT/scripts/scan-lab.sh" "$TARGET" scan_02

echo
echo "=== restoring banners for scan_03 ==="
( cd "$LAB_DIR" && docker compose start banners )
for _ in $(seq 1 30); do
  if nc -z "$BIND_IP" 21 2>/dev/null && nc -z "$BIND_IP" 2323 2>/dev/null; then
    break
  fi
  sleep 0.5
done
if ! nc -z "$BIND_IP" 21 2>/dev/null || ! nc -z "$BIND_IP" 2323 2>/dev/null; then
  echo "error: banner service did not come back on ${BIND_IP}" >&2
  exit 1
fi

echo
echo "=== scan_03: all lab services restored ==="
"$ROOT/scripts/scan-lab.sh" "$TARGET" scan_03

echo
echo "Captures written:"
ls -l "$LAB_DIR"/scan_01.xml "$LAB_DIR"/scan_02.xml "$LAB_DIR"/scan_03.xml
