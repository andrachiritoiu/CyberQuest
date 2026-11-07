#!/usr/bin/env bash
# Stop only the CyberQuest laboratory Compose project.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"

( cd "$LAB_DIR" && docker compose down )
echo "CyberQuest lab stopped. Unrelated containers were not touched."
