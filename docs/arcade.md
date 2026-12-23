# Game Hall (arcade mini games)

The Game Hall is a tile on the home screen. It opens after **10 rounds at a ★ level** (adults: always open).
Each game costs coins to enter and pays coins back for right answers, so it is both a reward and a coin sink.
Rules live in `src/arcade.js` (no DOM); the UI is the "Game Hall" block in `src/app.html`.
Balance check: `node tests/sim_arcade.cjs`. Browser test: `tests/e2e_arcade.py`.

## Games

| Game | Status |
|---|---|
| Stone Hop | live |
| Lane Runner | coming soon |
| Sky Gates | coming soon |
| Tower Defense | coming soon |

## Stone Hop

- The kid's buddy stands on a stone in a river. Three stones ahead each carry an answer; tap (or press 1/2/3 or ←/↑/→) to hop.
- Right: the stone holds, coins pop up, the river scrolls on. Wrong: the stone sinks, the right one glows, −1 heart.
- A monster chases from behind (bar at the top and the monster rising from the bottom). It only moves while a question
  is up, after a reading time that grows with the question length (`arcRead`). Right answers push it back.
  If it catches up: −1 heart and it drops back. It is slower for younger kids (`arcSlow`: grades 1-2 ×0.6, 3-4 ×0.8).
- 5 hearts. 30 stones to escape.
- Subjects: math, spelling, Chinese characters, science, geography, French, Japanese, music theory (if shown).
  Math typed answers get two nearby numbers as wrong stones; choice questions keep the right answer and 2 wrong ones.
- Level: the kid's current level, but **never below their ★ level** (`rewardFrom`), so an easy level cannot be used to farm coins.
- Right answers count for the "answer 20 right" daily quest; wrong ones go to the revenge list.
- Time in the Game Hall counts toward the parent play-time limits (mode "Game Hall" in the parent report).

## Coins (`ARC`)

| | |
|---|---|
| Entry | 100 |
| Each right answer | 5 |
| Every 5 in a row | +5 |
| Escaping (30 stones) | +30 |
| Most a run can pay | 160 |
| Runs per game per day with full rewards | 2; later runs pay half |
| Stopping early | pays what was earned so far |

Coins go in and out through the coin ledger as `arcade` (parent report: "Game Hall"). Week perks (gold, treasure) do not apply.
Per-day run counts and the best distance are kept in `mq_inv.arc` (synced).

## Balance (simulated, `node tests/sim_arcade.cjs`)

```
player          | gross run1 | net run1 | net run3+ | escape % | caught/run | minutes
grade 2, slow   |         55 |      -45 |       -72 |        0 |       0.67 | 2.8
grade 2, ok     |        102 |        2 |       -49 |       15 |       0.05 | 3.6
average         |         93 |       -7 |       -53 |        9 |       0.64 | 2.9
good            |        150 |       50 |       -25 |       75 |       0.00 | 3.2
top, fast       |        160 |       60 |       -20 |      100 |       0.00 | 2.4
guessing        |         13 |      -87 |       -93 |        0 |       0.00 | 0.4
ok
```

An average player roughly breaks even, good players gain about 50, and nobody gains from the third run of the day on.
Guessing loses almost the whole entry.
