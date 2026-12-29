# Adventure (single player)

Home → "🗺️ Adventure". There is one land per subject (12 lands), and every land is open from the start. Each land has endless **worlds** (see below), each an island with 12 stops on the big world map (see "Map"). A stop opens once a stop on a road leading to it has at least 1 star. Stars are saved per player in `mq_adv` (`{[kid]: {r: {[sid]: {stars:[12]}}, ts}}`), which cloud save syncs, newest record per player wins.

| Lands | |
|---|---|
| math Number Mountains · zh Ink Valley · spell Word Woods · fr Bonjour Bay · jp Cherry Isle · sci Lab Volcano | geo Atlas Plains · biz Market Town · theory Melody Meadow · ear Echo Caves · sight Note Tower · piano Piano Palace |

Each land has its own scenery behind the path (sky, hills, clouds and themed decorations from `ADV_SCENE`, drawn as one SVG by `advScene`). Story: the land's tier-3 dungeon boss (for example the Grammar Dragon) stole the Golden Star. An owl guide tells the story for the next stop.

## Map

One big world map, like a platformer overworld (code: the "big world map" block in `src/app.html`):

- Each land is **one row** of big islands in the ocean; its worlds run left to right (`advXY`, row `advRow`, sizes in `ADVW`).
  The rows are stacked: the lands the kid plays (practice rounds or adventure stars) come first, the rest after, each group in
  subject order (`advOrder`), so the kid's own lands are neighbours. Small **rainbow bridges** join the first stop of each
  land to the land rows above and below, so every land can be reached from the start; no central island.
- **Middle bridges** (`advBrg`): every island has a bridge stop facing the row below (`dn`, the stop in the middle band
  nearest that side) and one facing the row above (`up`). A rainbow bridge joins `dn` of land A world w to `up` of the
  next land B **same world w**. When the bridge stop on one side has a star, the bridge opens and so does the stop across it,
  even if B has not reached world w yet (a locked bridge is grey planks). From there the kid plays forward; stops behind open
  as the stops after them get stars, so they can walk back and fill in. Stop 1 of that world opens only the usual way.
- Which worlds are open (`advG`, `ADVG.acc`): world 1; the world after any beaten castle; the same world across an open
  middle bridge (repeated until nothing changes). `ADVG.max` = the newest open world, `ADVG.start` = stop 1 open.
- A locked island shows its castle boss (art and name) where the castle is.
- Every island has **12 stops on roads**, but the road map changes from island to island (`advLay(sid, w)`, layouts in
  `ADV_LAYS`). Lands and worlds step through the 6 layouts, and every second lap is mirrored, so there are 12 different
  islands and neighbouring lands never share one. Stop 1 is always the start and stop 12 always the castle.

| Layout | Shape | Mini boss | Star-gated treasure road |
|---|---|---|---|
| Forks | two forks that meet again (picture below) | stop 8 | – |
| Ladder | two parallel roads with a rung between them | stop 5 | stop 7 → 9 |
| Lake | a ring of roads around a lake | stop 8 | stop 8 → 10 |
| Pockets | a zigzag main road with dead-end side pockets (chest, shop) | stop 7 | stop 5 → 6 |
| Three roads | three roads from the start that meet at the mini boss before the castle | stop 10 | stop 3 → 6 |
| Diamonds | two diamonds one after the other | stop 5 | stop 5 → 8 |

  The Forks layout (Math world 1):

```
                 12 castle (boss)  →  bridge to the next world's island
                    |
                   11
                 /    \
          9 chest      10 fight
               |        |
          8 mini boss   |
                 \    /
                    7
                 /    \
          4 fight      6 shop
               |        |
          3 chest      5 fight
                 \    /
                    2
                    |
                    1  ←  rainbow bridges to the lands above/below (or from the previous world's castle)
```
(stop numbers as shown in the game, 1-based)

- A stop opens when a stop on a road leading to it has a star (a stop that already has stars stays open, so old saves keep
  working when a world's layout changes).
- **Star gates**: a road drawn dotted with a 🔒★★★ sign opens only when the stop before it has 3 stars (`[a, b, 3]` in a
  layout's roads, `advGate`). It always leads to a 💎 treasure vault. Gates only start from fights, mini bosses or puzzles. The bridge behind a castle (and the next island) opens when the
  castle has a star (a locked bridge is grey planks); a locked island is drawn faded with a lock and its boss.
- Pads: red = open, not cleared yet (pulsing); blue = cleared; grey = locked. Stars under each pad. Later worlds tint the island
  (`ADV_TINT`, Twilight, Frozen, Lava...).
- **Moving**: tap any open point on the map (any land, any open world): the buddy walks there along open roads and bridges
  (`advRoute`, breadth-first), the camera follows, and the stop opens on arrival. The position is kept per player on this
  device (`mq_advpos`, not synced); a new player starts at stop 1 of the land in focus.
- **Looking around**: drag the map (a drag never counts as a tap), zoom with − / +, 📍 jumps back to the buddy. A land tab moves
  the camera to that land's progress point (newest world, first open stop without a star, else its castle; `advFocus`); the
  world strip moves it to that world. Neither moves the buddy. The land/world in focus gives the owl's story line and the
  world strip (no title above the map; land names are pills on the map in dark text, readable in dark mode).
- **Wandering monsters**: 3 a day per world (seeded by date, land and world, `advWild`), beside roads next to open stops, on each
  land's newest world and the one in focus. They never block. Tapping one offers "Walk past" or "Fight!": 3 questions at the
  stop level, 2 right wins 6 coins × the world coin bonus and some XP (a loss gives 1 coin). A beaten monster is gone until
  tomorrow (`mq_adv[kid].wild`).
- "Next stop" on a result screen follows the roads (`advNext`).
- Old progress stays valid (stars are stored per land and world as before).

Tests: `tests/e2e_bigmap.py` (start point, walking across lands, land tab focus, drag, zoom, saved position), `tests/e2e_advmap.py`
(forks, walking, wandering monsters), `tests/e2e_bridges.py` (row order, middle bridges, walking over, castle in a bridged
world, bosses on locked islands), `tests/e2e_layouts.py` (all layouts connected, no overlapping pads, star gates,
vault, mini boss).

## Stops

Which stop is which depends on the island's layout (see Map).
Questions use the player's ★ level for that subject (`battleDefLv`).

| Stop | How it plays | Stars | First clear | Replay |
|---|---|---|---|---|
| ⚔️ Fight | battle vs the computer. The monster is the land's slime (stops 1–6) or golem (7–12). Monster HP is the buddy's HP × (0.6 + 0.04 × stop index) | win 1, win with ≥50% HP 2, ≥80% HP 3 | 12 coins, 30% chance of an item | 3 coins |
| ❓ Puzzle | 5 questions, no challenge questions | 3 right 1, 4 right 2, 5 right 3 | 10 coins | 3 coins |
| 🛡️ Mini boss | a fight against a stronger monster: questions one ★ level higher (up to the top of the player's range) | as a fight | 30 coins + 1 item | 8 coins |
| 🎁 Chest | opens at once | 3 | 20 coins + 1 item | – |
| 💎 Treasure vault | at the end of a star-gated road; opens at once | 3 | 45 coins + 2 items | – |
| 🏪 Shop | opens the bag & shop | 3 | – | – |
| 👹 Boss | solo raid at tier 3 against the land's dragon, with 2 computer buddies (from the player's own buddies when possible); questions at ★ level, not tier-3 level; boss HP is 70% of a normal tier-3 raid | win 1, win and you are standing 2, nobody knocked out 3 | 60 coins + 2 items | 15 coins |

A failed stop gives 2 coins (0 if you quit). XP for the buddy you played with: right answers, plus 8 (fight), 14 (mini boss), 4 (puzzle) or 20 (boss) when you get a star. A fight or mini boss win counts for the "win a battle" quest and a boss win for "clear a dungeon".

Adventure fights and boss raids are not saved as battle or dungeon records, so they do not change trophies, dungeon tiers or buddy unlocks.

Code: the `S.adv` context (`{sid, i, kind}`) goes into `start(false, adv)`, `startBattle()` (as `S.bt.adv`) or `startDungeon()` (as `S.dg.adv`). `finish`, `battleFinish` and `dungeonFinish` hand off to `advFinish`. Test: `tests/e2e_adventure.py`.

## Worlds

Like a platformer overworld: each land has World 1, 2, 3 and so on. Beating a world's boss (stop 12) opens the next world; the world map strip above the path shows done worlds (🚩), the newest one and the next locked one. Opening Adventure jumps to the newest world of the land; tapping a world on the map switches to it. The land tabs show the newest world and its stars.

| | World 1 | World n |
|---|---|---|
| Look | the land's scenery | a theme: Twilight, Frozen, Lava, Night, Crystal, Jungle, Golden, then again (`ADV_CH`; colour filter plus extra decorations) |
| Story | the boss stole the Golden Star | the boss stole that world's star (Sunset, Ice, Fire, Moon, Crystal, Emerald, Royal) |
| Questions | ★ level | ★ level + 1 every 2 worlds, up to the subject's top (`advLv`) |
| Fight monsters | slime (1-6), golem (7-12) | golem and dragon with the theme name, HP × (1 + 15% per world) (`advHpX`) |
| Boss | Expert dragon | World 2 Master (Shadow), 3 Legend, 4+ Mythic 1, 2... (`advBossTier`); still 70% HP |
| Coins | as in the table above | × (1 + 25% per world), at most double (`advCoinX`) |

Storage: world 1 stars stay in `r[sid].stars` (so old progress counts as World 1); world n uses `r[sid]['c'+n].stars`. Test: `tests/e2e_worlds.py`.

## Badges

🏅 on the map opens the badge sheet (`advBadgeSheet`). Six badges, counted from the map (`advBadgeCounts`), each with
bronze / silver / gold steps (`ADV_BADGES`):

| Badge | Counts | Steps |
|---|---|---|
| 🏰 Castle Breaker | castles beaten | 1 / 5 / 15 |
| 🛡️ Guardian Hunter | mini bosses beaten | 1 / 5 / 15 |
| 💎 Vault Raider | treasure vaults opened | 1 / 4 / 10 |
| 🌈 Bridge Walker | middle bridges opened | 1 / 3 / 8 |
| ⭐ Star Collector | stars on the map | 50 / 200 / 500 |
| 🗺️ Explorer | lands with stars | 2 / 4 / 7 |

A new step pays 20 / 40 / 80 coins once (`ADV_BADGE_COINS`; steps seen in `mq_inv.bdg`), with a banner. Test: `tests/e2e_badges.py`.

## Hoot's pick of the day

The owl's bar shows one land a day (`advRoutePick`, saved in `mq_inv.rt = {d, sid, done}`): among the lands the kid has
practised, the one with the most mistakes due for review, else the fewest stars in its newest world. "Go" moves the map
there. The first stop cleared there that day (first clear) pays its coins twice.

## Drawing a big map

Land labels and bridges are drawn at once. Each island (shape and stops) is a chunk: the ones near the camera are built
for the first paint, the rest in batches of 4 right after (`ADV.built` turns true when all are in), so a map with many
worlds opens quickly.
