# World boss

Home → "🌍 World Boss". Every player of Brain Blast fights the same boss each ISO week (Monday 00:00 UTC to the next Monday).

- Boss of the week: the "Titan of <land>" (art `boss_titan`, land names from Adventure) for subject `DG_SUBJ[(year + week) % 11]`, with that subject's element (`DG_BOSS_EL`). The screen says which element hits it harder.
- Shared HP: `WB.HP` = 30,000 for the week (change it in `src/app.html` as the player count grows).
- An attack is a solo raid: you plus two computer buddies, `WB.ROUNDS` = 10 rounds, questions in your current subject at your ★ level. It uses the tier-3 boss moves and the normal raid rules (elements, combo skills, items). The boss cannot die in one run; all damage you deal counts (capped at 800 per run).
- `WB.RUNS` = 3 attacks per player per day, counted when an attack ends. Damage is saved after every round (`bb_wb_live`), so leaving mid-attack (Leave, the top tabs, closing the page) still counts the damage so far as one attack; it is recorded when you leave, or on the next visit.
- Reward per attack: coins = damage ÷ 8 (max 40), XP = right answers + 10.
- When the week's total reaches the HP, everyone who hit the boss that week can claim a chest: 60 coins + 2 items (claim before the week ends).

## Data

| Where | What |
|---|---|
| Supabase `bb_world_hits` (SQL: `docs/world-boss.sql`) | one row per attack: week, anonymous device id (`bb_sdev`, the same one the stats use), damage. Insert only; at most 20 rows per device per day (trigger); damage 1–800 (check). |
| Supabase `bb_world_total(w)` | the week's total damage and number of devices; the only read the app can do |
| `mq_wb` (synced) | per player: `{w: {[week]: {dmg, runs, day, dayRuns, claimed}}, ts}` (last 6 weeks) |
| `bb_wb_pending` (this device only) | attacks not yet accepted by the server; sent again whenever the World Boss screen opens. Dropped when the week changes. |

No names, emails or account ids are sent. Offline, or before the SQL has been run, the screen says it cannot reach the world, keeps the damage locally and sends it later.

Test: `tests/e2e_world.py` (offline attack, then a faked server total via `window.__wbFake` to claim the chest).

## Abuse limits (in `docs/world-boss.sql`, trigger `bb_world_hits_limit`)
Anyone can insert a hit, so the database checks each one: the week must be this ISO week (UTC) or the one before,
damage 1 to 800, at most 20 runs per device per day and 80 per device per week, and at most 300 runs a minute from
everyone together (so a script that keeps changing its device id still cannot add damage quickly). Re-run the SQL
after changes; it is safe to run again.
