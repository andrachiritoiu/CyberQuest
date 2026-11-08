#!/usr/bin/env bash
# A11 — XML edge-case regression harness.
#
# Runs the real engine (com.cyberquest.engine.CyberQuestCli) twice on each
# selected fixture, compares the output with the expectations derived from the
# existing detection rules, and verifies byte-identical repeated output.
#
# No Docker, no Nmap, no network, and no backend are used. Generated output
# stays in a temporary directory that is deleted on exit.
#
# Usage: bash scripts/a11-xml-edge-cases.sh
# Exit:  0 when every case passes; 1 otherwise.

set -uo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"

TMP=""
cleanup() {
    if [ -n "$TMP" ] && [ -d "$TMP" ]; then
        rm -rf -- "$TMP"
    fi
}
trap cleanup EXIT

FAILURES=0

heading() { printf '\n=== %s ===\n' "$1"; }
pass() { printf '[PASS] %s\n' "$1"; }
fail() {
    FAILURES=$((FAILURES + 1))
    if [ -n "${2:-}" ]; then printf '[FAIL] %s — %s\n' "$1" "$2"; else printf '[FAIL] %s\n' "$1"; fi
}
have() { command -v "$1" >/dev/null 2>&1; }

FINDINGS_HEADER='file,ip,port,finding_code,severity'
SCORES_HEADER='file,network_score'

TMP="$(mktemp -d "${TMPDIR:-/tmp}/cyberquest-a11.XXXXXX")" || {
    printf 'ERROR: cannot create a temporary directory\n' >&2
    exit 1
}
EXPECTED="$TMP/expected"
mkdir -p "$EXPECTED"

write_expected() {
    local name="$1" score="$2"
    shift 2
    {
        printf '%s\n' "$FINDINGS_HEADER"
        if [ "$#" -gt 0 ]; then
            printf '%s\n' "$@"
        fi
    } >"$EXPECTED/$name.findings.csv"
    printf '%s\n%s.xml,%s\n' "$SCORES_HEADER" "$name" "$score" >"$EXPECTED/$name.scores.csv"
}

# check_case <label> <fixture-path> <expected-name> <valid|reject>
check_case() {
    local label="$1" fixture="$2" expected_name="$3" mode="${4:-valid}"
    local name dir rc1 rc2 ok=1
    name="$(basename "$fixture" .xml)"
    dir="$TMP/$name"
    mkdir -p "$dir/in" "$dir/out1" "$dir/out2"
    cp "$fixture" "$dir/in/"

    java -Dfile.encoding=UTF-8 -cp "$ROOT/engine/target/classes" \
        com.cyberquest.engine.CyberQuestCli "$dir/in" "$dir/out1" \
        >"$dir/run1.log" 2>&1
    rc1=$?
    java -Dfile.encoding=UTF-8 -cp "$ROOT/engine/target/classes" \
        com.cyberquest.engine.CyberQuestCli "$dir/in" "$dir/out2" \
        >"$dir/run2.log" 2>&1
    rc2=$?

    if [ "$rc1" -ne 0 ] || [ "$rc2" -ne 0 ]; then
        sed 's/^/       /' "$dir/run1.log" "$dir/run2.log"
        fail "$label" "engine exit codes $rc1/$rc2"
        return
    fi

    if ! diff -u "$EXPECTED/$expected_name.findings.csv" "$dir/out1/findings.csv" \
            >"$dir/findings.diff" 2>&1; then
        printf '       findings mismatch:\n'
        head -40 "$dir/findings.diff" | sed 's/^/       /'
        ok=0
    fi
    if ! diff -u "$EXPECTED/$expected_name.scores.csv" "$dir/out1/scores.csv" \
            >"$dir/scores.diff" 2>&1; then
        printf '       scores mismatch:\n'
        head -20 "$dir/scores.diff" | sed 's/^/       /'
        ok=0
    fi
    if ! cmp -s "$dir/out1/findings.csv" "$dir/out2/findings.csv" \
            || ! cmp -s "$dir/out1/scores.csv" "$dir/out2/scores.csv"; then
        printf '       repeated runs differ\n'
        ok=0
    fi
    if [ "$mode" = "reject" ]; then
        if ! grep -q "Parse error for $name.xml" "$dir/run1.log"; then
            printf '       expected a parse-error diagnostic for %s\n' "$name.xml"
            ok=0
        fi
        if grep -qiE "exception|stacktrace" "$dir/run1.log"; then
            printf '       unexpected exception text in the diagnostic:\n'
            grep -iE "exception|stacktrace" "$dir/run1.log" | head -5 | sed 's/^/       /'
            ok=0
        fi
    fi

    if [ "$ok" -eq 1 ]; then
        pass "$label"
    else
        fail "$label"
    fi
}

# --- Expected outputs, derived from the real engine and the existing rules ---
write_expected "a11-no-open-ports" 100
write_expected "a11-unknown-service" 95 \
    "a11-unknown-service.xml,198.51.100.11,,UNKNOWN_DEVICE,low"
write_expected "a11-host-down" 100
write_expected "a11-ipv6-only" 95 \
    "a11-ipv6-only.xml,2001:db8::1,,UNKNOWN_DEVICE,low" \
    "a11-ipv6-only.xml,2001:db8::1,22,SSH_OPEN,info"
write_expected "a11-empty-scan" 100
write_expected "a11-special-characters" 90 \
    "a11-special-characters.xml,198.51.100.13,80,HTTP_ADMIN_CLEARTEXT,medium"
write_expected "scan_01" 0 \
    "scan_01.xml,172.28.0.11,,UNKNOWN_DEVICE,low" \
    "scan_01.xml,172.28.0.11,6379,DB_EXPOSED,high" \
    "scan_01.xml,172.28.0.12,,UNKNOWN_DEVICE,low" \
    "scan_01.xml,172.28.0.13,,UNKNOWN_DEVICE,low" \
    "scan_01.xml,172.28.0.13,80,HTTP_ADMIN_CLEARTEXT,medium" \
    "scan_01.xml,172.28.0.14,,UNKNOWN_DEVICE,low" \
    "scan_01.xml,172.28.0.14,22,SSH_OPEN,info" \
    "scan_01.xml,172.28.0.15,,UNKNOWN_DEVICE,low" \
    "scan_01.xml,172.28.0.15,21,FTP_CLEARTEXT,medium" \
    "scan_01.xml,172.28.0.15,21,OUTDATED_SERVICE,high" \
    "scan_01.xml,172.28.0.15,1900,UPNP_EXPOSED,medium" \
    "scan_01.xml,172.28.0.15,2323,TELNET_OPEN,high"
write_expected "broken" ERROR
write_expected "wrong-root" ERROR
write_expected "xxe" ERROR

printf 'A11 XML edge-case regression\n'
printf 'repository: %s\n' "$ROOT"

heading "Preflight"
if [ ! -d "$ROOT/engine/target/classes" ]; then
    printf '       engine classes missing; building the engine module\n'
    ( cd "$ROOT" && ./mvnw -q -pl engine -DskipTests package ) || {
        printf 'ERROR: the engine did not build\n' >&2
        exit 1
    }
fi
printf '[PASS] engine classes present\n'
if have java; then printf '[PASS] java present\n'; else printf '[FAIL] java missing\n'; exit 1; fi

FIXTURES=(
    "$ROOT/lab/a11/a11-no-open-ports.xml"
    "$ROOT/lab/a11/a11-unknown-service.xml"
    "$ROOT/lab/a11/a11-host-down.xml"
    "$ROOT/lab/a11/a11-ipv6-only.xml"
    "$ROOT/lab/a11/a11-empty-scan.xml"
    "$ROOT/lab/a11/a11-special-characters.xml"
    "$ROOT/lab/scan_01.xml"
    "$ROOT/app/src/test/resources/xml/broken.xml"
    "$ROOT/app/src/test/resources/xml/wrong-root.xml"
    "$ROOT/app/src/test/resources/xml/xxe.xml"
)
missing=0
for fixture in "${FIXTURES[@]}"; do
    [ -f "$fixture" ] || { printf '       missing: %s\n' "$fixture"; missing=1; }
done
if [ "$missing" -eq 0 ]; then
    printf '[PASS] all fixtures present\n'
else
    printf '[FAIL] one or more fixtures are missing\n'
    exit 1
fi

if have python3; then
    if python3 -I - "${FIXTURES[@]:0:7}" <<'PY'
import sys
import xml.etree.ElementTree as ET

for path in sys.argv[1:]:
    root = ET.parse(path).getroot()
    if root.tag != "nmaprun":
        raise SystemExit(f"{path}: root is {root.tag}, expected nmaprun")
print("       valid fixtures are well-formed nmaprun documents")
PY
    then
        printf '[PASS] valid fixtures are well-formed XML\n'
    else
        printf '[FAIL] a valid fixture is not well-formed XML\n'
        exit 1
    fi
else
    printf '[SKIP] XML well-formedness (python3 not installed)\n'
fi

heading "Scenarios"
check_case "1. host with no open ports (synthetic)" \
    "$ROOT/lab/a11/a11-no-open-ports.xml" "a11-no-open-ports" valid
check_case "2. multiple hosts, TCP+UDP (genuine scan_01.xml)" \
    "$ROOT/lab/scan_01.xml" "scan_01" valid
check_case "3. unknown and missing service metadata (synthetic)" \
    "$ROOT/lab/a11/a11-unknown-service.xml" "a11-unknown-service" valid
check_case "4. host down with no ports (synthetic)" \
    "$ROOT/lab/a11/a11-host-down.xml" "a11-host-down" valid
check_case "5. IPv6-only host (synthetic)" \
    "$ROOT/lab/a11/a11-ipv6-only.xml" "a11-ipv6-only" valid
check_case "6. empty valid scan (synthetic)" \
    "$ROOT/lab/a11/a11-empty-scan.xml" "a11-empty-scan" valid
check_case "7. escaped XML characters (synthetic)" \
    "$ROOT/lab/a11/a11-special-characters.xml" "a11-special-characters" valid
check_case "8. malformed XML is rejected safely" \
    "$ROOT/app/src/test/resources/xml/broken.xml" "broken" reject
check_case "9. non-nmap root is rejected safely" \
    "$ROOT/app/src/test/resources/xml/wrong-root.xml" "wrong-root" reject
check_case "10. external entity (XXE) is rejected safely" \
    "$ROOT/app/src/test/resources/xml/xxe.xml" "xxe" reject

heading "Summary"
if [ "$FAILURES" -eq 0 ]; then
    printf 'A11 XML EDGE CASES: PASS (10 scenarios)\n'
    exit 0
fi
printf 'A11 XML EDGE CASES: FAIL (%d scenario(s))\n' "$FAILURES"
exit 1
