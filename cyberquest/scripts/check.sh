#!/usr/bin/env bash
# CyberQuest A12 — automated pre-merge check.
#
# Runs the repository's existing quality and security gates without Docker,
# live network scanning, a running backend, or a frontend build.
#
# Usage:  bash scripts/check.sh
# Exit:   0 only when every mandatory gate passes; 1 otherwise.
#
# Mandatory gates:
#   1. Maven test suite                    -> ./mvnw -q test
#   2. Maven packaging + required JARs     -> ./mvnw -q -DskipTests package
#   3. Official Validation Set comparison  -> real engine vs expected CSVs
#   4. Determinism                         -> two runs, identical SHA-256
#   5. Gitleaks                            -> repository configuration
#
# Advisory checks (reported, never change the exit code by themselves):
#   git diff --check, Bash syntax, Python syntax, required files.
#
# Known outstanding Gitleaks findings (currently two synthetic tokens in
# agent/src/test/java/ro/cyberquest/agent/AgentTest.java and one frontend
# storage-key match) keep the gate red until their owners fix them. This
# script never suppresses, ignores, or allowlists them.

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

M_NAMES=()
M_STATUS=()
A_NAMES=()
A_STATUS=()

pass_m() { M_NAMES+=("$1"); M_STATUS+=("PASS"); printf '[PASS] %s\n' "$1"; }
fail_m() {
    M_NAMES+=("$1"); M_STATUS+=("FAIL")
    if [ -n "${2:-}" ]; then printf '[FAIL] %s — %s\n' "$1" "$2"; else printf '[FAIL] %s\n' "$1"; fi
}
pass_a() { A_NAMES+=("$1"); A_STATUS+=("PASS"); printf '[PASS] %s\n' "$1"; }
fail_a() {
    A_NAMES+=("$1"); A_STATUS+=("FAIL")
    if [ -n "${2:-}" ]; then printf '[FAIL] %s — %s\n' "$1" "$2"; else printf '[FAIL] %s\n' "$1"; fi
}

heading() { printf '\n=== %s ===\n' "$1"; }
have() { command -v "$1" >/dev/null 2>&1; }

# Run the Maven wrapper from the repository root, even if it lost +x in a clone.
mvnw() {
    if [ -x "$ROOT/mvnw" ]; then
        ( cd "$ROOT" && "$ROOT/mvnw" "$@" )
    else
        ( cd "$ROOT" && bash "$ROOT/mvnw" "$@" )
    fi
}

# Find the official Validation Set. Priority:
#   1. $CYBERQUEST_VALIDATION_DIR
#   2. fixtures/validation (when fixtures are committed there)
#   3. sibling RSH2026_public_validation_set/public_validation_set
discover_validation_dir() {
    local candidate
    local -a candidates=()
    if [ -n "${CYBERQUEST_VALIDATION_DIR:-}" ]; then
        candidates+=("$CYBERQUEST_VALIDATION_DIR")
    fi
    candidates+=(
        "$ROOT/fixtures/validation"
        "$ROOT/../RSH2026_public_validation_set/public_validation_set"
        "$ROOT/../../RSH2026_public_validation_set/public_validation_set"
    )
    for candidate in "${candidates[@]}"; do
        [ -d "$candidate" ] || continue
        compgen -G "$candidate/V*_*.xml" >/dev/null 2>&1 || continue
        [ -f "$candidate/expected_findings.csv" ] || continue
        [ -f "$candidate/expected_scores.csv" ] || continue
        printf '%s\n' "$candidate"
        return 0
    done
    return 1
}

# Compare two CSV files as logical rows. The official expected files use CRLF;
# the engine writes LF by documented contract (engine/CLI.md). csv.reader
# normalizes line endings and quoting without dropping or reordering fields.
compare_csv() {
    local expected="$1"
    local actual="$2"
    local label="$3"
    if ! have python3; then
        printf '[FAIL] %s: python3 is required for CSV comparison\n' "$label"
        return 1
    fi
    python3 -I - "$expected" "$actual" "$label" <<'PY'
import csv
import sys

expected_path, actual_path, label = sys.argv[1], sys.argv[2], sys.argv[3]


def rows(path):
    with open(path, "r", encoding="utf-8-sig", newline="") as handle:
        return [tuple(row) for row in csv.reader(handle)]


expected = rows(expected_path)
actual = rows(actual_path)
if expected == actual:
    print(f"[PASS] {label}: {len(actual) - 1} data rows match the expected CSV")
    raise SystemExit(0)

print(f"[FAIL] {label}: expected {len(expected) - 1} rows, actual {len(actual) - 1} rows")
shown = 0
for index in range(max(len(expected), len(actual))):
    want = expected[index] if index < len(expected) else None
    got = actual[index] if index < len(actual) else None
    if want != got:
        print(f"  row {index + 1}: expected={want} actual={got}")
        shown += 1
        if shown >= 10:
            print("  ... more differences omitted")
            break
raise SystemExit(1)
PY
}

sha256_file() {
    local path="$1"
    if have sha256sum; then
        sha256sum "$path" | awk '{print $1}'
    elif have shasum; then
        shasum -a 256 "$path" | awk '{print $1}'
    else
        printf 'unavailable\n'
    fi
}

printf 'CyberQuest pre-merge check\n'
printf 'repository: %s\n' "$ROOT"
printf 'started:    %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')"

# ---------------------------------------------------------------------------
heading "Preflight"
# ---------------------------------------------------------------------------
for tool in java python3 gitleaks git; do
    if have "$tool"; then
        printf '[PASS] tool: %s\n' "$tool"
    else
        printf '[FAIL] tool: %s (not found)\n' "$tool"
    fi
done
if [ -f "$ROOT/mvnw" ]; then
    printf '[PASS] tool: mvnw\n'
else
    printf '[FAIL] tool: mvnw (missing)\n'
fi
if have java; then
    java -version 2>&1 | head -1 | sed 's/^/       /'
fi
if have gitleaks; then
    gitleaks version 2>/dev/null | sed 's/^/       gitleaks /'
fi

TMP="$(mktemp -d "${TMPDIR:-/tmp}/cyberquest-check.XXXXXX")" || {
    printf 'ERROR: cannot create a temporary directory\n' >&2
    exit 1
}
printf 'temp:       %s (removed on exit)\n' "$TMP"

# ---------------------------------------------------------------------------
heading "1/5 Maven tests — ./mvnw -q test"
# ---------------------------------------------------------------------------
if [ ! -f "$ROOT/mvnw" ]; then
    fail_m "Maven tests" "mvnw is missing"
elif ! have java; then
    fail_m "Maven tests" "java is not installed"
else
    mvnw -q test >"$TMP/mvn-test.log" 2>&1
    rc=$?
    if [ "$rc" -eq 0 ]; then
        pass_m "Maven tests"
    else
        printf '       last 120 lines of the Maven test log:\n'
        tail -n 120 "$TMP/mvn-test.log" | sed 's/^/       /'
        fail_m "Maven tests" "exit code $rc"
    fi
fi

# ---------------------------------------------------------------------------
heading "2/5 Maven package — ./mvnw -q -DskipTests package"
# ---------------------------------------------------------------------------
if [ ! -f "$ROOT/mvnw" ]; then
    fail_m "Maven package" "mvnw is missing"
elif ! have java; then
    fail_m "Maven package" "java is not installed"
else
    mvnw -q -DskipTests package >"$TMP/mvn-package.log" 2>&1
    rc=$?
    if [ "$rc" -ne 0 ]; then
        printf '       last 80 lines of the Maven package log:\n'
        tail -n 80 "$TMP/mvn-package.log" | sed 's/^/       /'
        fail_m "Maven package" "exit code $rc"
    else
        missing=()
        [ -f "$ROOT/app/target/cyberquest.jar" ] || missing+=("app/target/cyberquest.jar")
        compgen -G "$ROOT/engine/target/*.jar" >/dev/null 2>&1 || missing+=("engine/target/*.jar")
        if grep -q '<module>agent</module>' "$ROOT/pom.xml" 2>/dev/null; then
            compgen -G "$ROOT/agent/target/*.jar" >/dev/null 2>&1 || missing+=("agent/target/*.jar")
        fi
        if [ "${#missing[@]}" -eq 0 ]; then
            printf '       app/target/cyberquest.jar present\n'
            pass_m "Maven package"
        else
            printf '       missing artifacts: %s\n' "${missing[*]}"
            fail_m "Maven package" "packaging succeeded but required artifacts are missing"
        fi
    fi
fi

# ---------------------------------------------------------------------------
heading "3/5 Validation Set — real engine vs expected CSVs"
# ---------------------------------------------------------------------------
VALIDATION_DIR="$(discover_validation_dir || true)"
VALIDATION_OUT1="$TMP/validation/out1"
VALIDATION_OUT2="$TMP/validation/out2"
if [ -z "$VALIDATION_DIR" ]; then
    fail_m "Validation Set" "official fixtures not found (set CYBERQUEST_VALIDATION_DIR)"
elif [ ! -d "$ROOT/engine/target/classes" ]; then
    fail_m "Validation Set" "engine classes missing; the package gate must succeed first"
else
    printf '       fixtures: %s\n' "$VALIDATION_DIR"
    mkdir -p "$TMP/validation/in" "$VALIDATION_OUT1" "$VALIDATION_OUT2"
    # Copy only; the official fixtures are never modified.
    if ! cp "$VALIDATION_DIR"/V*_*.xml "$TMP/validation/in/"; then
        fail_m "Validation Set" "cannot copy the official XML fixtures"
    elif [ ! -f "$TMP/validation/in/V1_home_basic.xml" ]; then
        fail_m "Validation Set" "the official fixture set is incomplete"
    else
        ( cd "$ROOT" && java -Dfile.encoding=UTF-8 -cp engine/target/classes \
            com.cyberquest.engine.CyberQuestCli "$TMP/validation/in" "$VALIDATION_OUT1" ) \
            >"$TMP/validation/run1.log" 2>&1
        rc1=$?
        ( cd "$ROOT" && java -Dfile.encoding=UTF-8 -cp engine/target/classes \
            com.cyberquest.engine.CyberQuestCli "$TMP/validation/in" "$VALIDATION_OUT2" ) \
            >"$TMP/validation/run2.log" 2>&1
        rc2=$?
        printf '       engine runs: exit %s / %s\n' "$rc1" "$rc2"
        if [ "$rc1" -ne 0 ] || [ "$rc2" -ne 0 ]; then
            tail -n 20 "$TMP/validation/run1.log" "$TMP/validation/run2.log" | sed 's/^/       /'
            fail_m "Validation Set" "the engine CLI failed"
        elif compare_csv "$VALIDATION_DIR/expected_findings.csv" \
                "$VALIDATION_OUT1/findings.csv" "findings.csv"; then
            if compare_csv "$VALIDATION_DIR/expected_scores.csv" \
                    "$VALIDATION_OUT1/scores.csv" "scores.csv"; then
                pass_m "Validation Set"
            else
                fail_m "Validation Set" "scores.csv differs from the expected CSV"
            fi
        else
            fail_m "Validation Set" "findings.csv differs from the expected CSV"
        fi
    fi
fi

# ---------------------------------------------------------------------------
heading "4/5 Determinism — two identical engine runs"
# ---------------------------------------------------------------------------
if [ ! -f "$VALIDATION_OUT1/findings.csv" ] || [ ! -f "$VALIDATION_OUT2/findings.csv" ]; then
    fail_m "Determinism" "no completed validation runs to compare"
else
    findings1="$(sha256_file "$VALIDATION_OUT1/findings.csv")"
    findings2="$(sha256_file "$VALIDATION_OUT2/findings.csv")"
    scores1="$(sha256_file "$VALIDATION_OUT1/scores.csv")"
    scores2="$(sha256_file "$VALIDATION_OUT2/scores.csv")"
    printf '       findings run1: %s\n' "$findings1"
    printf '       findings run2: %s\n' "$findings2"
    printf '       scores   run1: %s\n' "$scores1"
    printf '       scores   run2: %s\n' "$scores2"
    if [ "$findings1" = "unavailable" ] || [ "$scores1" = "unavailable" ]; then
        fail_m "Determinism" "no SHA-256 tool available"
    elif [ "$findings1" = "$findings2" ] && [ "$scores1" = "$scores2" ]; then
        pass_m "Determinism"
    else
        printf '       first differing lines:\n'
        diff -u "$VALIDATION_OUT1/findings.csv" "$VALIDATION_OUT2/findings.csv" 2>/dev/null \
            | head -40 | sed 's/^/       /'
        fail_m "Determinism" "repeated runs produced different output"
    fi
fi

# ---------------------------------------------------------------------------
heading "5/5 Gitleaks — repository configuration"
# ---------------------------------------------------------------------------
if ! have gitleaks; then
    fail_m "Gitleaks" "gitleaks is not installed"
elif [ ! -f "$ROOT/.gitleaks.toml" ]; then
    fail_m "Gitleaks" ".gitleaks.toml is missing"
else
    gitleaks_report="$TMP/gitleaks.json"
    ( cd "$ROOT" && gitleaks dir . --config .gitleaks.toml --redact --no-banner \
        --report-format json --report-path "$gitleaks_report" ) \
        >"$TMP/gitleaks.log" 2>&1
    rc=$?
    if [ "$rc" -eq 0 ]; then
        pass_m "Gitleaks"
    elif [ -s "$gitleaks_report" ] && have python3; then
        python3 -I - "$gitleaks_report" <<'PY'
import json
import sys

findings = json.load(open(sys.argv[1], encoding="utf-8"))
print(f"       findings: {len(findings)}")
for item in findings[:20]:
    print(f"       - {item.get('RuleID')} {item.get('File')}:{item.get('StartLine')}")
if len(findings) > 20:
    print("       ... more findings omitted")
PY
        fail_m "Gitleaks" "exit code $rc; real findings reported above (values redacted)"
    else
        tail -n 20 "$TMP/gitleaks.log" | sed 's/^/       /'
        fail_m "Gitleaks" "exit code $rc; see the log above"
    fi
fi

# ---------------------------------------------------------------------------
heading "Advisory checks"
# ---------------------------------------------------------------------------
if have git && git -C "$ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    if git -C "$ROOT" diff --check >"$TMP/diff-check.log" 2>&1; then
        pass_a "git diff --check"
    else
        sed 's/^/       /' "$TMP/diff-check.log"
        fail_a "git diff --check" "whitespace errors found"
    fi
else
    printf '[SKIP] git diff --check (not a git work tree)\n'
fi

bash_syntax_ok=1
for script in "$ROOT"/scripts/*.sh; do
    [ -f "$script" ] || continue
    if ! bash -n "$script" >"$TMP/bash-syntax.log" 2>&1; then
        printf '       %s\n' "$script"
        sed 's/^/       /' "$TMP/bash-syntax.log"
        bash_syntax_ok=0
    fi
done
if [ "$bash_syntax_ok" -eq 1 ]; then
    pass_a "Bash syntax"
else
    fail_a "Bash syntax" "at least one script has a syntax error"
fi

if have python3; then
    python_syntax_ok=1
    for script in "$ROOT"/scripts/*.py "$ROOT"/lab/merge_nmap_xml.py; do
        [ -f "$script" ] || continue
        if ! python3 -I - "$script" <<'PY'
import sys
path = sys.argv[1]
compile(open(path, encoding="utf-8").read(), path, "exec")
PY
        then
            printf '       %s\n' "$script"
            python_syntax_ok=0
        fi
    done
    if [ "$python_syntax_ok" -eq 1 ]; then
        pass_a "Python syntax"
    else
        fail_a "Python syntax" "at least one Python file has a syntax error"
    fi
else
    printf '[SKIP] Python syntax (python3 not installed)\n'
fi

required_files_ok=1
for file in pom.xml mvnw app/pom.xml engine/pom.xml agent/pom.xml .gitleaks.toml \
        docs/api.md docs/RUNBOOK-LIVE.md; do
    if [ ! -f "$ROOT/$file" ]; then
        printf '       missing: %s\n' "$file"
        required_files_ok=0
    fi
done
if [ "$required_files_ok" -eq 1 ]; then
    pass_a "Required files"
else
    fail_a "Required files" "one or more required files are missing"
fi

if [ -n "$VALIDATION_DIR" ]; then
    fixtures_ok=1
    findings_header="$(head -n 1 "$VALIDATION_DIR/expected_findings.csv" | tr -d '\r')"
    scores_header="$(head -n 1 "$VALIDATION_DIR/expected_scores.csv" | tr -d '\r')"
    if [ "$findings_header" != "file,ip,port,finding_code,severity" ]; then
        printf '       unexpected findings header: %s\n' "$findings_header"
        fixtures_ok=0
    fi
    if [ "$scores_header" != "file,network_score" ]; then
        printf '       unexpected scores header: %s\n' "$scores_header"
        fixtures_ok=0
    fi
    if [ "$fixtures_ok" -eq 1 ]; then
        pass_a "Validation fixture headers"
    else
        fail_a "Validation fixture headers" "official CSVs have an unexpected schema"
    fi
else
    printf '[SKIP] Validation fixture headers (fixtures not found)\n'
fi

# ---------------------------------------------------------------------------
heading "Summary"
# ---------------------------------------------------------------------------
printf '%-34s %s\n' "MANDATORY CHECK" "RESULT"
for i in "${!M_NAMES[@]}"; do
    printf '%-34s %s\n' "${M_NAMES[$i]}" "${M_STATUS[$i]}"
done
printf '\n%-34s %s\n' "ADVISORY CHECK" "RESULT"
for i in "${!A_NAMES[@]}"; do
    printf '%-34s %s\n' "${A_NAMES[$i]}" "${A_STATUS[$i]}"
done

mandatory_failures=0
for status in "${M_STATUS[@]}"; do
    [ "$status" = "PASS" ] || mandatory_failures=$((mandatory_failures + 1))
done

printf '\n'
if [ "$mandatory_failures" -eq 0 ]; then
    printf 'PRE-MERGE CHECK: PASS (all %d mandatory gates)\n' "${#M_STATUS[@]}"
    exit 0
fi
printf 'PRE-MERGE CHECK: FAIL (%d of %d mandatory gates failed)\n' \
    "$mandatory_failures" "${#M_STATUS[@]}"
printf 'Note: Gitleaks findings (currently AgentTest.java and a frontend storage key)\n'
printf 'keep the gate red until their owners fix them; this script never suppresses them.\n'
exit 1
