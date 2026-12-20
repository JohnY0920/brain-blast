# Random and holiday events

Events come from playing, not from the clock, and last the whole day, so nobody has to log in at a set time or hurry. State is per player for today in `mq_inv.ev` (synced): `{d, portal, merch, mb, gift}`. Code: the "random and holiday events" block in `src/app.html` (`EV`, `REALM`, `holiday`, `evRoll`, `renderBQ`). Test: `tests/e2e_events.py` (fixes the page clock to Dec 20).

The events show as cards under the quest bar on the home screen (`#bq`). The old home "anime bonus" card is gone.

## Anime Realm portal

| | |
|---|---|
| Sure way | 3 perfect rounds in a row at a ★ level (the old bonus stars, now "portal stars") opens a portal. It stays open until used. |
| Surprise | After a normal round, once a day: if the player has 15+ right answers today, 30% chance (`EV.PORTAL_MIN`, `EV.PORTAL_P`). Open for the rest of the day. |
| Inside | 10 anime questions (`genAnime`), not counted for stars, levels or revenge questions. |
| Reward | coins = 3 x right (+20 for 10/10), an item at 8+ right (potion, energy, shield or feather), XP = right. 10/10 unlocks the secret buddy Galaxy Ghost. |
| After | The portal closes (`portal: 2` for the surprise one; the 3-star one resets the star count). |

The anime bank is `ANIME` in `src/music.js` plus `src/anime_more.js` (about 615 questions, mostly Japanese anime plus North American favourites such as Dog Man, SpongeBob, Marvel and Harry Potter; each with a Chinese twin in `ANIME_ZH`). Questions are picked by show first (`animePick`: weight = square root of the show's question count, shows with fewer than 4 questions share one group), so Pokémon and Naruto don't crowd out the rest. Check: `node tests/check_anime.cjs` (no duplicates, every question has Chinese, 4 different options, answer not given away in the prompt).

## Wandering merchant

After a normal round, once a day, 25% chance (`EV.MERCH_P`) if no portal opened from that round. The merchant sells 3 of potion, energy, shield, feather (fixed per player and day) at half price (rounded up), one of each, until the end of the day.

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
| 🌀 Portal Week | surprise portal chance x2, needs only 10 right today |
| 🗝️ Treasure Week | 1 in 4 games drops a free item |
| ⚔️ Boss Rush Week | 5 World Boss attacks a day instead of 3 |
| 📜 Quest Week | Hoot's quests give 50 coins instead of 25 |
| 🥚 Egg Week | Mystery Egg 30% off (210) |
