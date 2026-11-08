#!/usr/bin/env bash
# Offline verification of the existing A7 security-lab captures.
#
# This script performs NO Nmap, Docker, network, or Git operations. It copies
# the tracked lab captures to a temporary directory, runs the official engine
# CLI, and checks the before/after findings, resolved set and scores.
#
# Usage: bash scripts/security-lab-verify.sh
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
BEFORE="$ROOT/lab/before.xml"
AFTER="$ROOT/lab/after.xml"
CLASSES="$ROOT/engine/target/classes"

for file in "$BEFORE" "$AFTER"; do
    [[ -f "$file" ]] || { echo "missing $file" >&2; exit 1; }
done
if [[ ! -d "$CLASSES/com/cyberquest/engine" ]]; then
    echo "engine classes missing; run: ./mvnw -q -pl engine -DskipTests package" >&2
    exit 1
fi

TMP="$(mktemp -d "${TMPDIR:-/tmp}/cyberquest-lab-verify.XXXXXX")"
trap 'rm -rf -- "$TMP"' EXIT
cp -- "$BEFORE" "$AFTER" "$TMP/"
mkdir -- "$TMP/out"

echo "Running the official engine on the saved lab captures (no network)..."
java -Dfile.encoding=UTF-8 -cp "$CLASSES" com.cyberquest.engine.CyberQuestCli "$TMP" "$TMP/out"

python3 -I - "$TMP/out/findings.csv" "$TMP/out/scores.csv" <<'PY'
import csv
import sys

findings_path, scores_path = sys.argv[1], sys.argv[2]

def rows(path):
    with open(path, encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))

findings = rows(findings_path)
scores = {row["file"]: row["network_score"] for row in rows(scores_path)}

def codes(name):
    return {row["finding_code"] for row in findings if row["file"] == name}

def keys(name):
    return {(row["ip"], row["port"], row["finding_code"])
            for row in findings if row["file"] == name}

before, after = codes("before.xml"), codes("after.xml")
resolved = sorted({row["finding_code"] for row in findings
                   if row["file"] == "before.xml"
                   and (row["ip"], row["port"], row["finding_code"]) not in keys("after.xml")})

required_before = {"FTP_CLEARTEXT", "TELNET_OPEN", "DB_EXPOSED", "HTTP_ADMIN_CLEARTEXT"}
removed_after = {"FTP_CLEARTEXT", "TELNET_OPEN", "HTTP_ADMIN_CLEARTEXT",
                 "OUTDATED_SERVICE", "UPNP_EXPOSED"}
expected_resolved = {"FTP_CLEARTEXT", "TELNET_OPEN", "HTTP_ADMIN_CLEARTEXT",
                     "OUTDATED_SERVICE", "UPNP_EXPOSED"}

errors = []
if not required_before <= before:
    errors.append(f"before is missing: {sorted(required_before - before)}")
if after & removed_after:
    errors.append(f"after still reports resolved findings: {sorted(after & removed_after)}")
if set(resolved) != expected_resolved:
    errors.append(f"resolved set mismatch: {resolved}")
if scores.get("before.xml") != "0" or scores.get("after.xml") != "55":
    errors.append(f"unexpected scores: {scores}")
try:
    improved = int(scores.get("after.xml", -1)) > int(scores.get("before.xml", -1))
except (TypeError, ValueError):
    improved = False
if not improved:
    errors.append("score did not improve")

print("\nBefore findings:", ", ".join(sorted(before)))
print("After findings: ", ", ".join(sorted(after)))
print("Resolved:       ", ", ".join(resolved))
print("Scores:          before", scores.get("before.xml"), "-> after", scores.get("after.xml"))
if "MQTT_EXPOSED" in before or "MQTT_EXPOSED" in after:
    print("MQTT_EXPOSED:     detected")
else:
    print("MQTT_EXPOSED:     NOT detected (saved capture reports service name")
    print("                  'mosquitto version 1.6.15'; official exact-match rule unchanged)")

if errors:
    print("\nFAIL:")
    for error in errors:
        print(" -", error)
    raise SystemExit(1)
print("\nPASS: before/after findings, resolved set and score match the saved lab baseline.")
PY
