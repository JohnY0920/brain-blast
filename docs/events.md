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

The anime bank is `ANIME` in `src/music.js` plus `src/anime_more.js` (about 380 questions, each with a Chinese twin in `ANIME_ZH`). Check: `node tests/check_anime.cjs` (no duplicates, every question has Chinese, 4 different options, answer not given away in the prompt).

## Wandering merchant

After a normal round, once a day, 25% chance (`EV.MERCH_P`) if no portal opened from that round. The merchant sells 3 of potion, energy, shield, feather (fixed per player and day) at half price (rounded up), one of each, until the end of the day.

## Holidays

| Event | Dates | World boss | Home |
|---|---|---|---|
| Winter Festival | Dec 15 to Jan 2 | Snow King (`boss_snowman`, water) | 🎄 bar, falling snow |
| Lunar New Year | 7 days before to 15 days after the new year (`LNY` table, 2027-2032) | Nian Beast (`boss_nian`, fire) | 🧧 bar |

The holiday boss replaces the weekly titan in World Boss (same HP, rounds and chest; damage still counts for that week). The first tap on the holiday bar each day gives a gift (20 coins + a candy); after that it opens World Boss.
