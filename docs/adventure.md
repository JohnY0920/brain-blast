# Adventure (single player)

Home → "🗺️ Adventure". There is one land per subject (11 lands), and every land is open from the start. Each land has endless **worlds** (see below), each with 12 stops on a path. A stop opens once the stop before it has at least 1 star. Stars are saved per player in `mq_adv` (`{[kid]: {r: {[sid]: {stars:[12]}}, ts}}`), which cloud save syncs, newest record per player wins.

| Lands | |
|---|---|
| math Number Mountains · zh Ink Valley · spell Word Woods · fr Bonjour Bay · jp Cherry Isle · sci Lab Volcano | geo Atlas Plains · biz Market Town · theory Melody Meadow · ear Echo Caves · sight Note Tower |

Each land has its own scenery behind the path (sky, hills, clouds and themed decorations from `ADV_SCENE`, drawn as one SVG by `advScene`). Story: the land's tier-3 dungeon boss (for example the Grammar Dragon) stole the Golden Star. An owl guide tells the story for the next stop.

## Stops

Order: fight, puzzle, chest, fight, fight, shop, puzzle, fight, chest, fight, puzzle, boss.
Questions use the player's ★ level for that subject (`battleDefLv`).

| Stop | How it plays | Stars | First clear | Replay |
|---|---|---|---|---|
| ⚔️ Fight | battle vs the computer. The monster is the land's slime (stops 1–6) or golem (7–12). Monster HP is the buddy's HP × (0.6 + 0.04 × stop index) | win 1, win with ≥50% HP 2, ≥80% HP 3 | 12 coins, 30% chance of an item | 3 coins |
| ❓ Puzzle | 5 questions, no challenge questions | 3 right 1, 4 right 2, 5 right 3 | 10 coins | 3 coins |
| 🎁 Chest | opens at once | 3 | 20 coins + 1 item | – |
| 🏪 Shop | opens the bag & shop | 3 | – | – |
| 👹 Boss | solo raid at tier 3 against the land's dragon, with 2 computer buddies (from the player's own buddies when possible); questions at ★ level, not tier-3 level; boss HP is 70% of a normal tier-3 raid | win 1, win and you are standing 2, nobody knocked out 3 | 60 coins + 2 items | 15 coins |

A failed stop gives 2 coins (0 if you quit). XP for the buddy you played with: right answers, plus 8 (fight), 4 (puzzle) or 20 (boss) when you get a star. A fight win counts for the "win a battle" quest and a boss win for "clear a dungeon".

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
