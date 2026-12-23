# Random and holiday events

Events come from playing, not from the clock, and last the whole day, so nobody has to log in at a set time or hurry. State is per player for today in `mq_inv.ev` (synced): `{d, portal, merch, mb, gift}`. Code: the "random and holiday events" block in `src/app.html` (`EV`, `REALM`, `holiday`, `evRoll`, `renderBQ`). Test: `tests/e2e_events.py` (fixes the page clock to Dec 20).

The events show as cards under the quest bar on the home screen (`#bq`). The old home "anime bonus" card is gone.

## Secret portal (Anime Realm or Game Realm)

| | |
|---|---|
| Opens | only after 3 perfect rounds at a ★ level (in total, they need not be in a row; a non-perfect round keeps the stars) ("portal stars"; 2 in Portal Week, `portalNeed`). No random portals. |
| Where to | each portal leads at random to the Anime Realm or the Game Realm (`portalKind`, fixed per portal from its key) |
| Tries | 3 per portal (`PORTAL_TRIES`, `mq_inv[kid].pt = {key, n}`): starting the realm uses a try, leaving early does not give it back. After the last try the portal closes and the stars start again (`portalTidy`). |
| Inside | 10 anime questions (`genAnime`) or 10 video game questions (`genGames`), not counted for stars, levels or revenge questions. Both pick a show/series first (`showPick`: weight = square root of its question count, shows with fewer than 4 questions share one group). |
| Reward | coins = 3 x right (+20 for 10/10), an item at 8+ right (potion, energy, shield or feather), XP = right. 10/10 unlocks the secret buddy Galaxy Ghost. |
| After finishing | the portal closes and the star count restarts (`portalReset`, after the newest round even if the device clock is behind). |

Question banks: anime in `ANIME` (`src/music.js` + `src/anime_more.js`), games in `GAMES` (`src/games.js`: Mario, Zelda, Kirby, Sonic, Minecraft, Animal Crossing, Splatoon, Donkey Kong, Smash Bros., Pac-Man, Tetris and more; game questions that used to be in the anime bank are moved there on load). Every item has a Chinese twin in `ANIME_ZH`. Check: `node tests/check_anime.cjs` (both banks: no duplicates, Chinese for every item, 4 different options, answer not given away in the prompt).

## Flickering portal (portal games)

After a practice round (25%, `EV.ARC_P`) or an adventure stop, battle or dungeon raid (15%, `EV.ARC_P2`), at most 4 a day and one open at a time, once a kid has done 5 rounds, battles or adventure stops: a portal to a free mini game (Stone Hop, Lane Runner, Sky Gates or Tower Defense; 10 questions, bonus for finishing). The result screen asks whether to jump in; an unused portal stays on home until the end of the day; entering closes it. Parents can open one from the parent area ("Try a portal game", behind the PIN). Details: `docs/arcade.md`.

## Wandering merchant

After a normal round, once a day, 25% chance (`EV.MERCH_P`). The merchant sells 3 of potion, energy, shield, feather (fixed per player and day) at half price (rounded up), one of each, until the end of the day.

## Holidays

Checked in this order (`HOLI` in `src/app.html`); the first match wins.

| Event | Dates | World boss (art, element) |
|---|---|---|
| 🎄 Winter Festival | Dec 15 to Jan 2 (plus falling snow on home) | Snow King (`boss_snowman`, water) |
| 💝 Valentine's Week | Feb 12 to 15 | Heart Golem (`boss_heart`, wood) |
| 🧧 Lunar New Year | 3 days before to 8 days after (`LNY` table, 2027-2032) | Nian Beast (`boss_nian`, fire) |
| ☘️ St. Patrick's Week | Mar 13 to 18 | Clover Sprite (`boss_clover`, wood) |
| 🐣 Spring Egg Hunt | 5 days before Easter to Easter Monday (computed) | Giant Egg (`boss_egg`, thunder) |
| 🍁 Canada Day | Jun 28 to Jul 3 | Maple Moose (`boss_maple`, fire) |
| 🦃 Thanksgiving | 4 days before to 1 day after Canadian Thanksgiving (2nd Monday of October) | Gobble King (`boss_turkey`, wood) |
| 🎃 Halloween | Oct 24 to Nov 1 | Pumpkin King (`boss_pumpkin`, dark) |

The World Boss is decided per ISO week (`wbHoliday`): if any day of the week falls in a holiday, that holiday's boss holds for the whole week, so the boss never changes mid-week (when two holidays share a week, the first day that matches wins). The holiday boss replaces the weekly titan in World Boss (same HP, rounds and chest; damage still counts for that week). The first tap on the holiday bar each day gives a gift (20 coins + a candy); after that it opens World Boss.

## Weekly themes

Every week without a holiday has a theme with one perk (`WEEKS`, picked by ISO week number mod 8), shown as a bar on home. So there is always something new each week.

| Theme | Perk |
|---|---|
| 💰 Gold Rush Week | coins x1.5 from every game (`grant`) |
| ⭐ Buddy Training Week | buddy XP x2 |
| 🧳 Market Week | the merchant comes every day |
| 🌀 Portal Week | 2 perfect rounds open the portal (instead of 3) |
| 🗝️ Treasure Week | 1 in 4 games drops a free item |
| ⚔️ Boss Rush Week | 5 World Boss attacks a day instead of 3 |
| 📜 Quest Week | Hoot's quests give 50 coins instead of 25 |
| 🥚 Egg Week | Mystery Egg 30% off (210) |
