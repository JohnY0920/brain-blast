# Portal games (hidden arcade mini games)

The games are a surprise: nothing on the home screen mentions them. After a normal round there is a **15% chance**
(`EV.ARC_P`, rolled in `evRoll`) that a flickering portal appears, **at most 4 a day** (`ARC_PER_DAY`) and one open at a time,
for a kid who has done **10 rounds at a ★ level** (adults: no minimum). The result screen asks right away:
"Spend 🪙100 to jump in?" (Yes / Not now). An unused portal waits on the home screen (event card) until the end of the day.
**Each portal is one run**: entering closes it. The game behind it is picked at random from the live games (`ARC_LIVE`).
State: `mq_inv.ev` (`ao` open, `an` shown today, `arcG` game).
The game uses the subject just played (or the current subject) if it is one of the game subjects, else math.
Rules live in `src/arcade.js` (no DOM); the UI is the "portal games" block in `src/app.html` (shared core plus one object per game in `ARC_G`).
Balance check: `node tests/sim_arcade.cjs`. Browser test: `tests/e2e_arcade.py`.

**Trying a game (parents):** Parent area (behind the PIN) → "Try a portal game" → pick a game. A portal to that game appears on the
home screen at once for the kid selected in the parent area, without the 10-round minimum; entering still costs coins (`arcTry`).
There is deliberately no URL or other way a kid could open a portal on demand.

## Shared rules (all games)

- Questions at the kid's current level, but **never below their ★ level** (`rewardFrom`), so an easy level cannot be used to farm coins.
- Subjects: math, spelling, Chinese characters, science, geography, French, Japanese, music theory (if shown).
  Math typed answers get two nearby numbers as wrong choices; choice questions keep the right answer and 2 wrong ones (3 choices).
- 5 hearts. A wrong answer costs a heart; the right one is shown.
- Right answers count for the "answer 20 right" daily quest; wrong ones go to the revenge list.
- Time counts toward the parent play-time limits (mode "Portal games" in the parent report).
- The 🔊 button reads the question again.

## Games

| Game | How it plays | Finish |
|---|---|---|
| Stone Hop | buddy on a stone in a river; 3 stones ahead carry the answers; tap (or 1/2/3, ←/↑/→) to hop. A monster chases from behind; it moves only after a reading time that grows with the question length (`arcRead`), right answers push it back, catching costs a heart. Slower for grades 1-4 (`arcSlow`). | 30 stones |
| Lane Runner | the buddy runs down a road with 3 lanes; a row of 3 answer gates comes down the road. Tap a gate to run into it at once, or swipe / ←→ to change lanes: when the gates arrive, the lane you are in is your answer. Time to arrive = 8 s + reading time, a little faster each gate, slower for younger kids (`laneTime`). | 30 gates |
| Sky Gates | the same with a rocket: 3 sky lanes, ring gates fly in from the right; tap a ring, or swipe / ↑↓ and Enter. | 30 gates |
| Tower Defense | monsters walk a winding path to the castle in 7 waves. 4 tower spots; a right answer gives ⚡1 (+1 more on 5 in a row). Tap a spot to build (⚡2) or upgrade (⚡3, ⚡4, up to level 3); towers hit the monster furthest along in range. A monster that reaches the castle costs a heart. Questions keep coming under the field (3 answer buttons, or 1/2/3). | survive all 7 waves |

Tower Defense numbers (`TD`): tower damage per second 2.2 / 3.8 / 5.6, range 14 (path is 100 long), wave w (0-6) has 3+w monsters with 6+2.8w HP at speed 6+0.6w,
one every 3.2 s, 7 s between waves, first wave after 6 s, start with ⚡3.

## Coins (`ARC`)

| | |
|---|---|
| Entry | 100 |
| Each right answer | 5 |
| Every 5 in a row | +5 |
| Finishing (escape / 30 gates / all waves) | +30 |
| Most a run can pay | 160 |
| Runs per game per day with full rewards | 2; later runs pay half |
| Stopping early | pays what was earned so far |

Coins go in and out through the coin ledger as `arcade` (parent report: "Portal games"). Week perks (gold, treasure) do not apply.
Per-day run counts per game and the best result are kept in `mq_inv.arc` (synced).

## Balance (simulated, `node tests/sim_arcade.cjs`)

```
Stone Hop
player          | gross run1 | net run1 | net run3+ | finish % | minutes
grade 2, slow   |         54 |      -46 |       -73 |        0 | 2.7
grade 2, ok     |        103 |        3 |       -48 |       16 | 3.6
average         |         93 |       -7 |       -53 |        8 | 2.9
good            |        150 |       50 |       -25 |       76 | 3.2
top, fast       |        160 |       60 |       -20 |      100 | 2.4
guessing        |         13 |      -87 |       -93 |        0 | 0.4

Lane games
player          | gross run1 | net run1 | net run3+ | finish % | minutes
grade 2, slow   |         63 |      -37 |       -68 |        1 | 3.0
grade 2, ok     |        103 |        3 |       -48 |       16 | 3.5
average         |        104 |        4 |       -48 |       16 | 3.2
good            |        150 |       50 |       -25 |       76 | 3.1
top, fast       |        160 |       60 |       -20 |      100 | 2.3
guessing        |         13 |      -87 |       -93 |        0 | 0.4

Tower Defense
player          | gross run1 | net run1 | net run3+ | finish % | minutes
grade 2, slow   |         65 |      -35 |       -67 |       51 | 2.5
grade 2, ok     |         97 |       -3 |       -51 |       71 | 2.6
average         |        100 |        0 |       -50 |       61 | 2.5
good            |        151 |       51 |       -25 |       87 | 2.7
top, fast       |        160 |       60 |       -20 |      100 | 2.7
guessing        |         13 |      -87 |       -93 |        0 | 0.4

ok
```

An average player roughly breaks even, good players gain about 50, and nobody gains from the third run of a game on a day.
Guessing loses almost the whole entry.
