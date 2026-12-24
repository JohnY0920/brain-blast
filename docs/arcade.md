# Portal games (hidden arcade mini games)

The games are a surprise: nothing on the home screen mentions them. After a normal practice round there is a **25% chance**
(`EV.ARC_P`, rolled in `evRoll`), and after an adventure stop, a battle or a dungeon raid a **15% chance** (`EV.ARC_P2`,
`arcAfterAct`, shown on the result screen), that a flickering portal appears, **at most 4 a day** (`ARC_PER_DAY`) and one open
at a time, for a kid who has done **5 things** of any kind: practice rounds, battles or cleared adventure stops (`ARC_UNLOCK`,
`arcRounds`; adults: no minimum). The result screen asks right away:
"Jump in!" / "Not now". **Entering is free.** An unused portal waits on the home screen (event card) until the end of the day.
**Each portal is one run**: entering closes it. The game behind it is picked at random from the live games (`ARC_LIVE`).
State: `mq_inv.ev` (`ao` open, `an` shown today, `arcG` game).
The game uses the subject just played (or the current subject) if it is one of the game subjects, else math.
Rules live in `src/arcade.js` (no DOM); the UI is the "portal games" block in `src/app.html` (shared core plus one object per game in `ARC_G`).
All ten portal games are canvas games (Stone Hop, Lane Runner, Sky Gates and Tower Defense were moved from HTML/CSS scenes in December 2026; their rules did not change, and Tower Defense keeps its answer buttons under the field). Canvas games use the engine in `src/canvas.js` (`cvMount`: fixed logical size drawn at device pixel ratio, 60 fps loop, particles, floating text,
screen shake, fitted text, SVG symbols such as the buddy as images); a game object may set `noBoost`, `endDelay` (ms before the
end screen) and `endNote()` (extra line on the end screen). Test for all canvas games: `tests/e2e_cvgames.py` (`BB_CV` to pick games).
Balance check: `node tests/sim_arcade.cjs`. Browser test: `tests/e2e_arcade.py`.

**Trying a game (parents):** Parent area (behind the PIN) → "Try a portal game" → pick a game. A portal to that game appears on the
home screen at once for the kid selected in the parent area, without the minimum (`arcTry`).
There is deliberately no URL or other way a kid could open a portal on demand.

## Shared rules (all games)

- A run is a normal round: **10 questions** (`ARC.LEN`) at the kid's current level, but never below their ★ level (`rewardFrom`).
- Subjects: math, spelling, Chinese characters, science, geography, French, Japanese, music theory (if shown).
  Math typed answers get two nearby numbers as wrong choices; choice questions keep the right answer and 2 wrong ones (3 choices).
- **3 hearts** (`ARC.HEARTS`). A wrong answer costs a heart; the right one is shown. Out of hearts ends the run.
- **Hold to speed up** (lane games and Tower Defense): hold the screen anywhere except on an answer (long press, 0.22 s), or hold
  the right mouse button, or hold ↑ (Lane Runner) / → (Sky Gates). Time runs ×3 (`ARC.BOOST`) and speed lines show. So a kid
  who knows the answer can get there quickly; tapping a gate still answers at once.
- Right answers count for the "answer 20 right" daily quest; wrong ones go to the revenge list.
- Time counts toward the parent play-time limits (mode "Portal games" in the parent report).
- The 🔊 button reads the question again. HUD: hearts, progress, ✔ right answers.

## Games

| Game | How it plays | Finish |
|---|---|---|
| Stone Hop | canvas game: buddy on a lily pad in a river; 3 stones ahead carry the answers; tap (or 1/2/3, ←/↑/→) to hop. A monster chases from behind; it moves only after a reading time that grows with the question length (`arcRead`), right answers push it back, catching costs a heart. Slower for grades 1-4 (`arcSlow`). | 10 questions |
| Lane Runner | canvas game: the buddy runs down a road with 3 lanes (trees, curbs, hills); a row of 3 answer arches comes down the road. Tap an arch to run into it at once, or swipe / ←→ to change lanes: when the arches arrive, the lane you are in is your answer. Time to arrive = 6 s + reading time, 1.5% faster each question (down to 80%), slower for younger kids (`laneTime`). | 10 questions |
| Sky Gates | canvas game: the same with a rocket: 3 sky lanes, rainbow rings fly in from the right over clouds and mountains; tap a ring, or swipe / ↑↓ and Enter. | 10 questions |
| Kart Race | canvas game: a pseudo-3D road with curves and hills, 4 karts (the buddy drives the red one). The question shows above, 3 answer buttons below. A right answer fires nitro (faster for 1.8 s), a wrong one or running out of time (`laneTime` + 1.5 s, bar on top) spins the kart (slow for 1.3 s). The computer karts drive a little faster than the base speed (`KT.AI`), so quick right answers are what wins; the place (1st-4th) when the 10th question is done is shown at the end. | 10 questions |
| Space Shooter | canvas game: 3 saucers carry the answers and sink toward the ship over `laneTime` (red line = danger). Tap a saucer (or 1/2/3): the ship flies under it and fires; the right one explodes, the others warp away; a wrong one raises a shield and the right one fires back. Hold to speed up. | 10 questions |
| Fruit Slice | canvas game on a wooden board: 3 fruits with the answers are thrown up and fall back within `laneTime`. Swipe through (or tap) the right one: it splits in two with juice and a stain; a wrong one flashes red. All fallen = too slow. Hold to speed up. | 10 questions |
| Brick Breaker | canvas game: move the paddle (drag, mouse or ←→) to keep the ball breaking bricks (lost balls come back, no penalty; cleared wall = next level). 3 answer capsules fall; catch or tap the right one for a power-up (2 more balls, wide paddle 8 s or fireball 7 s); a wrong or missed one shrinks the paddle for 6 s. No hold-to-speed-up. | 10 questions |
| Rhythm Notes | canvas game on a stage: small notes fall to the beat (every 0.5 s) in 3 lanes; the 3 answer notes fall together and reach the line after `laneTime`. Tap the lane (or 1/2/3) with the right answer, any time; tapping as it crosses the line shows PERFECT. Past the line = too late. Hold to speed up. | 10 questions |
| Stack Tower | canvas game: 3 answer buttons below. A right answer brings a block that swings above the tower: tap (or Space) to drop it; the overhang breaks off and falls; a drop within 5 px is PERFECT and grows the block back 6 px (it drops by itself after 3.5 s). A wrong answer (or time out) crumbles the block. The sky turns to sunset and night as the tower grows; the end screen shows floors and perfect drops. | 10 questions |
| Tower Defense | canvas field: monsters come out of a cave and walk a winding dirt path to the castle in 4 waves. 4 tower spots; a right answer gives ⚡1 (+1 more every 5 in a row). Tap a spot to build (⚡2) or upgrade (⚡3, ⚡4, up to level 3); towers shoot the monster furthest along in range. A monster that reaches the castle costs a heart. Questions come under the field (3 answer buttons, or 1/2/3) and stop after 10; then hold the field to speed up the last waves. | survive all 4 waves |

Tower Defense numbers (`TD`): tower damage per second 2.6 / 4.4 / 6.4, range 15 (path is 100 long), wave w (0-3) has 3+w monsters with 6+3.2w HP at speed 6.5+0.8w,
one every 2.6 s, 5 s between waves, first wave after 5 s, start with ⚡3.

## Reward (`arcReward`)

| | |
|---|---|
| Entry | free |
| Each right answer | 1 coin (like a normal round) |
| Finishing (10 questions with hearts left / all waves) | +10 coins and 1 item |
| Perfect run (finished, no wrong answer, never caught, no monster through) | +10 more coins and a 2nd item |
| Stopping early | 1 coin per right answer, no bonus |

Plus buddy XP (right answers, +5 for finishing). Coins go through the coin ledger as `arcade` (parent report: "Portal games").
Per-day run counts per game and the best result are kept in `mq_inv.arc` (synced). Portals are limited to 4 a day, so there is no
other daily cap.

## Balance (simulated, `node tests/sim_arcade.cjs`)

A simulated kid who knows the answer holds to speed up. Fails if guessing finishes, or good/average players rarely finish,
or a run takes more than 2.5 minutes.

```
Stone Hop
player          | coins | items | finish % | perfect % | minutes
grade 2, slow   |   8.8 |  0.33 |       30 |         3 | 1.5
grade 2, ok     |  15.2 |  0.78 |       68 |        11 | 1.4
average         |  14.1 |  0.70 |       59 |        11 | 1.2
good            |  21.7 |  1.29 |       93 |        36 | 1.0
top, fast       |  27.0 |  1.73 |      100 |        74 | 0.7
guessing        |   1.6 |  0.00 |        0 |         0 | 0.2

Lane games
player          | coins | items | finish % | perfect % | minutes
grade 2, slow   |   9.5 |  0.39 |       37 |         2 | 1.7
grade 2, ok     |  15.2 |  0.78 |       68 |        10 | 1.7
average         |  10.0 |  0.41 |       39 |         3 | 1.1
good            |  21.5 |  1.27 |       93 |        34 | 1.1
top, fast       |  27.1 |  1.74 |      100 |        74 | 1.0
guessing        |   1.5 |  0.00 |        0 |         0 | 0.4

Tower Defense
player          | coins | items | finish % | perfect % | minutes
grade 2, slow   |  12.4 |  0.87 |       74 |        13 | 1.0
grade 2, ok     |  16.2 |  1.08 |       86 |        22 | 1.1
average         |  15.9 |  1.02 |       83 |        19 | 1.0
good            |  21.7 |  1.31 |       94 |        37 | 1.0
top, fast       |  27.0 |  1.73 |      100 |        73 | 1.0
guessing        |   1.6 |  0.00 |        0 |         0 | 0.2

ok
```
