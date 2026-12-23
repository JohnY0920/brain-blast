# Rewards: coins, items, buddy levels, daily quests, revenge

All of this is per player, saved in localStorage and synced by cloud save.

| Key | What it holds | Sync merge |
|---|---|---|
| `mq_inv` | `{[kid]: {coins, items:{candy,battery,potion,energy,shield,feather}, xp:{[char]:n}, q:{d,list,subs,chest}, ts}}` | per player, newer `ts` wins |
| `mq_wrong` | `{[kid]: {ts, list:[{sid,lv,q,ts}]}}` (last 60 wrong questions) | per player, newer `ts` wins |

## Coins and loot

| Event | Coins | Items | Buddy XP |
|---|---|---|---|
| Practice round | score (0–10), +10 for 10/10 | – | score |
| Battle win | 20 | 1 random item (60%) | right answers + 10 |
| Battle draw / loss | 10 / 5 (0 if you give up) | – | right answers |
| Dungeon clear (you got at least half right) | 15 × tier | 1 item, 2 from tier 3 | right answers + 5 × tier |
| Dungeon loss | 5 (0 if you leave) | – | right answers |
| Online battle or raid | coins and XP ×1.5; first online game each day: +20 coins and 1 item | | |
| Daily quest | 25 each | chest for all 3: +30 coins and 1 item | – |

Random item odds: candy, battery and potion 2/9 each; energy drink, shield and feather 1/9 each.

## Items (`BT_ITEMS` in `battle.js`)

| Item | Price | Effect |
|---|---|---|
| 🍬 Candy | 15 | heal 12 |
| 🔋 Mini Battery | 20 | +1 energy |
| 🧪 Health Potion | 45 | heal 30 |
| 🥤 Energy Drink | 60 | +3 energy |
| 📜 Shield Scroll | 60 | block the next hit |
| 🪶 Phoenix Feather | 90 | dungeons: get back up with 40 HP |

Prices went up by half in Dec 2026 because events (portal, merchant, holiday gifts, weekly perks) pay out more coins.

**Portal games** (hidden; a flickering portal may appear after a practice round (25%) or an adventure stop, battle or raid (15%), up to 4 a day, after 5 things done): free mini games of 10 questions: 1 coin per right answer, finishing adds 10 coins and an item, a perfect run 10 more coins and a 2nd item. See `docs/arcade.md`.

**Mystery Egg** (shop, below the shelves): 300 coins (210 in Egg Week). Hatches a random buddy the player does not have yet (not the secret ones); disabled when none are left. This is the big thing to save coins for.

The shop (home "Shop" tile, or "Bag & shop" on the quests card) is the Owl Shop: items stand on wooden shelves with price tags; tap one to see what it does and how many you have, then buy. Items sit as round buttons next to the skill buttons in battles. One item per round, during the question. Solo: works at once. Online: sent with the answer and applied first in the round.

## Buddy levels

Only the buddy you play with gains XP. Going from level L to L+1 needs 10 × L² XP (10, 40, 90 … 810; 2,850 to reach Lv 10). Cap Lv 10.
In battles and dungeons (`btLevel`): +1 max HP per level above 1, and +1 to every normal hit from Lv 6. Online, each side sends its own level.

## Daily quests

Three per day per player, picked from the date and player id. Pool: answer 20 right, win a battle, clear a dungeon, perfect round, unleash 3 skills or ultimates, 5 fast answers, play 3 subjects, beat 2 old mistakes, play an online battle or raid, trigger a combo skill in a raid, clear 2 Adventure stops, beat an Adventure boss. Shown on the home screen with claim buttons.

Professor Hoot (猫头鹰教授, the app's owl) hands out the quests. On the home card they are one slim bar (`#qToggle`): owl, "Quests" and the next quest (or "Reward ready!" / "All done today"), a 🎁 when a reward waits (the owl hops), three progress dots and ▼. Tap to open the list. Inside, a line from the owl (`npcLine`) changes with the day's state:

| State | Hoot says |
|---|---|
| nothing done | greets the player by name and names the first quest |
| some done | "n/3 done" and the next quest |
| a reward to claim | asks the player to tap Claim |
| after a claim | thanks the player and says what they got (6 s), chest line for the third |
| all claimed | "come back tomorrow" |

Each open quest has a small "Go ›" link (`QUEST_GO`) that opens the mode that counts for it: practice (right, perfect, fast, subjects, revenge), battle vs computer (battleWin, skill), battle vs a real player (online), dungeon (dungeon, combo), Adventure at the newest world of the last land (adv, advBoss). Test: `tests/e2e_quests.py`.

## Revenge

Every wrong answer (not in the secret realms) is saved (`wrongAdd`, up to 60 per player, with how often it was missed). It is reviewed with **spacing**: it is due 1 day later; each right answer moves it on 3 days, then 7 days; the 3rd right answer masters it (removed, counted per subject in `mq_wrong[kid].m`); a wrong answer starts it over (`REV_GAP`, `REV_N`, `wrongHit`). Practice rounds get up to 2 **due** mistakes of that subject (most overdue first); battles and dungeons get 1. A revenge question that you get right shows "REVENGE! 1/3 · back in 3 days" (or "MASTERED!"), gives +1 extra energy in battles and dungeons, and counts for the quest.

## Move recap

After each round the answer panel shows a card for any skill, ultimate, fizzle or item you used: what the move does and what it did this round. Skill and ultimate cut-ins stay up longer and close on tap.

## First-steps tour

New players get a 3-step tour from Professor Hoot on the home screen (`TUT`, `renderTut`, state `mq_inv[kid].tut`: 0 play Practice, 1 open the quests bar, 2 open the shop, 3 "all set", 4 done). The target button glows (`.tutpulse`). "Skip tour" ends it. Players who already have rounds (from before the tour existed) never see it. Test: `tests/e2e_tour.py`.

## Buddy book

"📖 Buddy book n/43" next to the buddies opens a sheet with every buddy (`renderDex`): found ones in colour with element and level (tap opens the buddy card), the rest as silhouettes with how to get them (normal: perfect round or Mystery Egg; secret: the unlock hint, name hidden as ???). Filters: all, found, not yet. Test: `tests/e2e_tour.py`.

## Coin ledger

Every coin change is logged per day in `mq_inv[kid].led` (`ledger(v,'i'|'o',key,n)`, kept 21 days): earned by practice, battle, dungeon, adventure, world, realm, quests, gift; spent on shop, merchant, egg. `grant()` takes an optional `src`, otherwise it guesses from the current mode (`coinSrc`). The parent report shows the last 7 days.

## Buddy forms

A buddy's look grows with its level (`EVO_LV`, `evoForm`, drawn by `kidSvg` wherever the buddy appears): Lv 1-3 Rookie,
Lv 4-6 Pro (twinkling sparkles), Lv 7-9 Super (blue glow and sparkles), Lv 10 Legend (gold glow, sparkles and a crown).
The buddy book shows the form; the level-up message says "evolved" when a new form starts.

## Family board

On the Scores page, with 2 or more players: this week's (Monday to Sunday) right answers in practice rounds per player,
with rounds and days played, most right answers first (`famWeek`, `renderFam`). Test: `tests/e2e_family.py`.
Parent report (behind the PIN): "Mistakes to review" lists per subject how many are waiting, due today and mastered, and the 5 questions missed most often. Test: `tests/e2e_review.py`.
