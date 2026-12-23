#!/usr/bin/env bash
# Runs the fast checks and browser tests against a local build; fails if any test prints anything but "errors []".
# Used by .github/workflows/tests.yml; also works locally: bash tests/ci.sh
set -u
cd "$(dirname "$0")/.."
node build.mjs >/dev/null || exit 1
node tests/check_music.cjs >/tmp/bb_music.txt || { cat /tmp/bb_music.txt; exit 1; }
node tests/check_anime.cjs || exit 1
node tests/check_science.cjs || exit 1
node tests/sim_arcade.cjs >/tmp/bb_arc.txt || { cat /tmp/bb_arc.txt; exit 1; }
python3 -m http.server 5173 --directory dist >/dev/null 2>&1 &
SRV=$!; trap 'kill $SRV' EXIT; sleep 1
fail=0
for t in ${BB_TESTS:-e2e_smoke e2e_tips e2e_quests e2e_events e2e_tour e2e_family e2e_worlds e2e_dungeon_online e2e_parent e2e_review e2e_china e2e_account e2e_signin e2e_world e2e_adventure e2e_advmap e2e_bigmap e2e_layouts e2e_bridges e2e_badges e2e_arcade e2e_audio}; do
  out=$(timeout 600 python3 "tests/$t.py" 2>&1); last=$(printf '%s\n' "$out" | grep '^errors' | tail -1)
  if [ "$last" = "errors []" ]; then echo "ok   $t"; else echo "FAIL $t"; printf '%s\n' "$out" | tail -60; fail=1; fi
done
exit $fail
