#!/usr/bin/env bash
# A7 remediation: remove the admin page and disable the vulnerable banner service.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"

for name in cyberquest-nginx cyberquest-banners; do
  if ! docker inspect "$name" >/dev/null 2>&1; then
    echo "error: $name is missing; run ./scripts/lab-up.sh first" >&2
    exit 1
  fi
done

( cd "$LAB_DIR" && NGINX_INDEX_FILE=./nginx/status.html docker compose up -d --force-recreate nginx )
( cd "$LAB_DIR" && docker compose stop banners )

echo "Remediated: nginx serves the neutral status page; banners service is stopped."
