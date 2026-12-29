#!/usr/bin/env bash
# Runs the fast checks and browser tests (tests/browser_tests.txt, 3 at a time) against a local build; fails if any test prints anything but "errors []".
# Used by .github/workflows/tests.yml; also works locally: bash tests/ci.sh
set -u
cd "$(dirname "$0")/.."
node build.mjs >/dev/null || exit 1
node tests/check_compat.mjs || exit 1
node tests/check_music.cjs >/tmp/bb_music.txt || { cat /tmp/bb_music.txt; exit 1; }
node tests/check_piano.cjs || exit 1
node tests/check_anime.cjs || exit 1
node tests/check_science.cjs || exit 1
node tests/check_gen.mjs >/tmp/bb_gen.txt || { cat /tmp/bb_gen.txt; exit 1; }
node tests/check_members.mjs >/tmp/bb_mem.txt || { cat /tmp/bb_mem.txt; exit 1; }
node tests/check_weekly.mjs >/tmp/bb_wk.txt || { cat /tmp/bb_wk.txt; exit 1; }
node tests/sim_arcade.cjs >/tmp/bb_arc.txt || { cat /tmp/bb_arc.txt; exit 1; }
python3 -m http.server 5173 --directory dist >/dev/null 2>&1 &
SRV=$!; trap 'kill $SRV' EXIT; sleep 1
fail=0
TESTS=${BB_TESTS:-$(grep -v '^#' tests/browser_tests.txt)}
OUT=$(mktemp -d); export OUT
run_one(){ timeout 600 python3 "tests/$1.py" >"$OUT/$1.txt" 2>&1; }
export -f run_one
printf '%s\n' $TESTS | xargs -P "${BB_JOBS:-3}" -I{} bash -c 'run_one {}'
for t in $TESTS; do
  last=$(grep '^errors' "$OUT/$t.txt" | tail -1)
  if [ "$last" = "errors []" ]; then echo "ok   $t"; else echo "FAIL $t"; tail -60 "$OUT/$t.txt"; fail=1; fi
done
exit $fail
