#!/usr/bin/env bash
# A7 restore: return the lab to the original vulnerable before-state.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"

( cd "$LAB_DIR" && NGINX_INDEX_FILE=./nginx/index.html docker compose up -d --force-recreate nginx )
( cd "$LAB_DIR" && docker compose start banners )

echo "Restored: nginx serves the original Admin Login page; banners service is running."
