# Brain Blast: notes for Claude Code

- Edit sources in `src/`, never `dist/` (generated). Build with `node build.mjs`.
- `src/app.html` holds the whole UI in one `{ ... }` block script; helpers `$`, `esc`, `tr(en, zh)` (UI language), `LL(en, zh)` (spoken line).
  Any user-entered text (player names) must go through `esc()` before entering HTML.
- Players live in `settings().guests` (localStorage key `mq_settings`); `syncGuests()` rebuilds `KIDS` and `DEF` from it.
  Allowance/money rewards are switched off in the web version: `syncGuests()` sets `noBank: true` for every player, so payout code paths are unreachable.
- Battle mode: rules engine `src/battle.js` (no DOM; simulate balance in Node), UI in `src/app.html` ("battle vs the computer"), spec `docs/battle.md`. Keep the doc's tables in sync when changing numbers. `tests/e2e_battle.py` plays full battles (`?bbtest` exposes state to the test).
- Every new UI string needs both languages: `tr('English', '中文')`, or `data-zh` on static HTML.
- Run `python3 tests/e2e_smoke.py` against a local server (`BB_URL`, default http://localhost:5173/) before pushing; it must print `errors []`.
- Git: branch → PR → merge to `main`; Vercel deploys `main`. Never commit `.env` or keys.
