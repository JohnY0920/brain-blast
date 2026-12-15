# Brain Blast: notes for Claude Code

- Edit sources in `src/`, never `dist/` (generated). Build with `node build.mjs`.
- `src/app.html` holds the whole UI in one `{ ... }` block script; helpers `$`, `esc`, `tr(en, zh)` (UI language), `LL(en, zh)` (spoken line).
  Any user-entered text (player names) must go through `esc()` before entering HTML.
- Players live in `settings().guests` (localStorage key `mq_settings`); `syncGuests()` rebuilds `KIDS` and `DEF` from it.
  Allowance/money rewards are switched off in the web version: `syncGuests()` sets `noBank: true` for every player, so payout code paths are unreachable.
- Battle mode: rules engine `src/battle.js` (no DOM; simulate balance in Node), UI in `src/app.html` ("battle vs the computer"), spec `docs/battle.md`. Keep the doc's tables in sync when changing numbers. `tests/e2e_battle.py` plays full battles (`?bbtest` exposes state to the test).
- Dungeon raids: rules engine `src/dungeon.js` (no DOM, reuses battle characters/skills), UI in `src/app.html` ("dungeon raids"), spec `docs/dungeon.md` (keep its tables in sync with `DG`/`DG_TIERS`). `tests/e2e_dungeon.py` plays full raids.
- Adventure: map per subject with 12 stops (fight, puzzle, chest, shop, boss), stars in `mq_adv` (synced); reuses battle, dungeon and practice with `S.adv`; spec `docs/adventure.md`.
- World boss: one shared boss a week (`WB` in `src/app.html`), Supabase table `bb_world_hits` + function `bb_world_total` (SQL in `docs/world-boss.sql`), player data `mq_wb` (synced); spec `docs/world-boss.md`, test `tests/e2e_world.py`.
- Events: random Anime Realm portal and wandering merchant, holiday bosses (`mq_inv.ev`, today only); spec `docs/events.md`, test `tests/e2e_events.py`. Anime questions: `ANIME` in `src/music.js` + `src/anime_more.js` (each needs its `ANIME_ZH` twin), check `node tests/check_anime.cjs`.
- Rewards: coins, items, buddy levels, daily quests (given by Professor Hoot the owl in a slim bar on the home card, test `tests/e2e_quests.py`) and revenge questions (`mq_inv`, `mq_wrong`, both synced); spec `docs/rewards.md`.
- Parent tools: play-time tracking (`mq_usage`), parent area with PIN, report and limits (`mq_parent`), anonymous stats (Supabase table `bb_sessions`, SQL in `docs/analytics.sql`), Vercel Web Analytics; spec `docs/parent.md`, test `tests/e2e_parent.py`. Never send names, emails or account ids in stats.
- Online battles: `src/online.js` (Supabase Realtime, no tables; `?bbnet=local` uses BroadcastChannel so two tabs can play). Spec in `docs/battle.md`. The Supabase publishable key there is public by design; never add the secret/service_role key.
- Cloud save: `src/sync.js` (Supabase Auth email code + table `bb_progress`, SQL in `docs/supabase.sql`, setup in `docs/cloud-save.md`). The app calls `window.bbSyncDirty(key)` from `store.set`; keys synced: mq_settings, mq_rounds, mq_battles, mq_dungeons, mq_prefs, mq_kid, mq_parent, mq_usage, mq_inv, mq_wrong, mq_adv, mq_wb. Deleting a player must add its id to `settings.removed`.
- Question content follows the UI language: `core.js` has global `QLANG` (set in `applyLang()`) and `qz(en, zh)` for generator text; `banks.js` translates fixed prompts via `PROMPT_ZH`/`PROMPT_RX` inside `choiceQ`; geography names live in `src/geo_zh.js`; the country table and extra facts (with their Chinese) live in `src/geo_data.js` (loaded before `banks.js`; `geoBuild()` turns countries into capital/continent questions); science, tech & business and anime questions have Chinese twins in `src/content_zh.js` (keyed by the English question, applied with `zhItem`). Adding or editing a question in those banks needs the matching Chinese entry. New generator text needs a `qz(...)` twin.
- Music subjects (theory, ear, sight) use RCM levels (1 = Prep, 2-9 = RCM 1-8, 10 = adult): generators `genRcmTheory`, `genRcmEar`, `genRcmSight` at the end of `src/music.js`, spec `docs/music-rcm.md`, check `node tests/check_music.cjs`.
- Every new UI string needs both languages: `tr('English', '中文')`, or `data-zh` on static HTML.
- New players: Hoot's 3-step tour (`mq_inv.tut`), buddy book (`renderDex`), coin ledger for the parent report (`mq_inv.led`, `grant({src})`); see `docs/rewards.md`, test `tests/e2e_tour.py`.
- World Boss hits are sent only from brainblast.online / *.vercel.app (`WB_LIVE`, or `?bbworld`), so local copies and CI never touch the shared boss.
- CI: `.github/workflows/tests.yml` runs `bash tests/ci.sh` (build, music/anime checks, browser tests) on every PR and push to main.
- Run `python3 tests/e2e_smoke.py` against a local server (`BB_URL`, default http://localhost:5173/) before pushing; it must print `errors []`.
- Git: branch → PR → merge to `main`; Vercel deploys `main`. Never commit `.env` or keys.
