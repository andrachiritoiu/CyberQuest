#!/usr/bin/env bash
# Invoked only by check.ps1 with explicit Git Bash and real Python paths.
set -uo pipefail

ROOT="$(cygpath -u "$CYBERQUEST_CHECK_ROOT")" || exit 1
SHIM="$(cygpath -u "$CYBERQUEST_PYTHON_SHIM")" || exit 1
BASH_EXECUTABLE="$(cygpath -u "$BASH")" || exit 1
export PATH="$SHIM:${BASH_EXECUTABLE%/*}:$PATH"
cd -- "$ROOT" || exit 1

if ! python3 --version; then
    printf 'ERROR: the real Python 3 shim did not start.\n' >&2
    exit 1
fi

"$BASH_EXECUTABLE" --noprofile --norc "$ROOT/scripts/check.sh"
check_status=$?
"$BASH_EXECUTABLE" --noprofile --norc "$ROOT/scripts/a11-xml-edge-cases.sh"
a11_status=$?

printf '\nCHECK.SH EXIT: %s\nA11 EXIT: %s\n' "$check_status" "$a11_status"
if [ "$check_status" -eq 0 ] && [ "$a11_status" -eq 0 ]; then
    printf 'WINDOWS CHECK: PASS\n'
    exit 0
fi
printf 'WINDOWS CHECK: FAIL\n'
exit 1
