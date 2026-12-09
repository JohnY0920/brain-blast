# Dungeon raids

A team of 1 to 5 fights one boss together. Rules engine: `src/dungeon.js` (no DOM; it reuses the battle characters and skills from `src/battle.js`). UI: `src/app.html` (search for "dungeon raids"). Test: `tests/e2e_dungeon.py`.

Keep the tables here in sync with the numbers in `DG` and `DG_TIERS`.

## Dungeons

Every visible subject has three dungeons, one per difficulty (11 subjects, 33 dungeons). Bosses use 3 art templates (slime, golem, dragon) in the subject's colour; names are in `DG_BOSSES`.

| Difficulty | Boss HP | Boss hit | Special move | Special moves, in order |
|---|---|---|---|---|
| 1 Easy | 70 × team size | 9 | every 3 rounds | Crushing Blow, Ground Smash, Hurry Up |
| 2 Hard | 68 × team size | 10 | every 2 rounds | Rock Shield, Life Drain, Ground Smash, Curse, Hurry Up |
| 3 Expert | 72 × team size | 11 | every 2 rounds | Curse, Crushing Blow, Rock Shield, Ground Smash, Life Drain, Silence, Regenerate, Hurry Up; plus Twin Strike (teams of 3+) and Enraged below 30% HP |

- Hard opens after you clear Easy in that subject, Expert after Hard.
- Question level: each player answers their own questions. Easy uses the player's ★ level for the subject (the same default as battles), Hard uses ★ + 1, Expert ★ + 2 (never above the subject's top level for that player). Challenge questions are one level higher.
- Every question has a time limit (15 seconds, 10 after Hurry Up). In dungeons and battles the clock starts as soon as the question is on screen; questions you have to listen to (spelling, ear training) start it after the sound plays.
- A run counts as a clear only if the team beats the boss and the player got at least half of their own answers right (stored as `carried` otherwise), so a child cannot just let the computer teammates win.

## A round

Every round each team member answers their own question (15 seconds; 10 after Hurry Up). Then, in this order:

1. Every member who answered right hits the boss: the normal hit or challenge hit of their character type, as in battles (crits and "next hit ×2" too). A boss shield soaks up damage first.
2. A wrong answer or running out of time costs that member 5 HP.
3. A right challenge answer fires the member's skill, unless the boss used Silence last round.
4. The boss acts. On its special-move rounds (every 3rd round on Easy, every 2nd on Hard and Expert) it uses its next special move; otherwise it hits one random standing member (two on Expert with 3+ players).
5. Ongoing effects tick: poison on the boss, Curse on members, team auras.
6. Anyone at 0 HP is knocked out. The run ends when the boss is at 0 (win), everyone is knocked out (lose), or after 15 rounds (lose).

Knocked-out members keep answering: 2 right in a row brings them back with 30 HP.

The HUD always shows the boss's next special move and how many rounds away it is.

## Boss special moves

| Move | Effect |
|---|---|
| Crushing Blow | Instead of the normal hit: hits the standing member with the least HP for 1.8 × the boss hit |
| Ground Smash | Instead of the normal hit: hits every standing member for 80% of the boss hit |
| Life Drain | Instead of the normal hit: hits one member; the boss heals 1.5 × the damage dealt |
| Rock Shield | Normal hit, then a shield that soaks up the next 10 damage per team member |
| Curse | Normal hit; every standing member loses 4 HP a round for 3 rounds (a cleanse removes it) |
| Regenerate | Normal hit; the boss heals 10% of its HP |
| Hurry Up | Normal hit; next round everyone gets only 10 seconds |
| Silence | Normal hit; next round no skills can fire |
| Twin Strike (Expert, teams of 3+) | Normal hits land on 2 different members |
| Enraged (Expert) | Below 30% HP the boss hits 50% harder for the rest of the fight |

## Skills in a dungeon

Battle skills are reused. Only the three team characters' skills (Battle Song, Blessing, Starfall) reach the whole team; every other heal, shield or cleanse goes to **one** member the caster picks (themselves included). The pick screen shows each standing teammate with their HP; after 8 seconds (or for computer teammates) it goes to the member with the lowest share of HP. Self-only skills (Soul Steal, Rebirth, Meteor Boost, Wild Magic, Power Up, Magma Armor) never ask.

| Battle effect | In a dungeon |
|---|---|
| Heal | The picked member heals the full amount (team skills: everyone) |
| Block the next hit | The picked member gets the blocks (team skills: everyone) |
| Remove bad effects | Cleans the picked member's Curse (team skills: everyone) |
| Next hit ×2, bounce back | Caster only |
| Poison, weaken | On the boss (weaken lowers the boss hit) |
| Freeze | The boss skips its next attack |
| Only 10 seconds (Chill, Shrink Ray, Thunder Dash) | Breaks the boss's Rock Shield |
| Challenge hit bonus | Same as in battles |

## Dungeon characters

Unlocked by clearing dungeons. In battles they are ordinary characters (type + skill); their dungeon power works only in dungeons, so battles stay fair.

| Character | How to unlock | Type · skill | Dungeon power |
|---|---|---|---|
| Captain Pi | Clear Math Hard | Burst · Power Up | +25% damage in Math dungeons |
| Abacus Knight | Clear Math Expert | Tank · Shield | −25% damage taken in Math dungeons |
| Inky Quill | Clear Spelling Hard | Critical · Chill | +25% damage in Spelling dungeons |
| Book Owl | Clear Spelling Expert | Tank · Caring Hug | −25% damage taken in Spelling dungeons |
| Compass Scout | Clear Geography Hard | Critical · Valor | +25% damage in Geography dungeons |
| Globe Turtle | Clear Geography Expert | Tank · Bamboo Snack | −25% damage taken in Geography dungeons |
| Ink Brush | Clear Chinese characters Expert | Steady · Caring Hug | +20% damage, −20% damage taken in that subject |
| Chef Pierre | Clear French Expert | Tank · Bamboo Snack | same, French |
| Little Samurai | Clear Japanese Expert | Critical · Frost Bite | same, Japanese |
| Lab Whiz | Clear Science Expert | Burst · Poison | same, Science |
| Tiny Tycoon | Clear Tech & business Expert | Steady · Power Up | same, Tech & business |
| Maestro | Clear Music theory Expert | Critical · Chill | same, Music theory |
| Rhythm Drummer | Clear Ear training Expert | Burst · Thunder Dash | same, Ear training |
| Piano Pal | Clear Sight reading Expert | Steady · Shield | same, Sight reading |
| Melody Bard | Clear 3 different dungeons | Steady · Battle Song (+4, team heal 12) | Aura: every team member hits 2 harder |
| Sun Cleric | Clear 8 different dungeons | Tank · Blessing (team heal 18, cleanse, block) | Aura: the team heals 3 HP every round |
| Star Sage | Clear 15 different dungeons | Burst · Starfall (+10, weaken 4 and poison 5 for 3 rounds) | Aura: the boss hits everyone 3 less |

Auras of the same kind do not stack (the strongest one counts).

## Solo play

Solo raids put the player with 2 computer teammates (random regular buddies). Their accuracy follows the player's recent scores at that subject and level, like the battle bot.

## Online team raids

Room code only (no random matching), 2 to 5 players. Code in `src/app.html` ("online team raids"), transport `netChannel` from `src/online.js` on channel `bb-dg-NNNN` (`?bbnet=local` for tests).

- The host makes a room from the dungeon sheet; the subject and difficulty selected there are used. The host may pick only difficulties they have opened; friends can join any raid.
- Each player answers at their own level for that subject and difficulty.
- The host runs the rules. Players send `{k:'ans', r, id, ok, ch}` for each round. When every player still in the room has answered (or 45 seconds after the host answered), the host resolves the round and sends `{k:'res', r, ev, ans, st}`. Everyone shows the same events and takes the host's state.
- A player who is gone from the room for 15 seconds (or sends `bye`) is played by the computer for the rest of the raid. If the host leaves, the raid ends for everyone.
- An answer that arrives after the host has resolved the round counts as a miss.
- Friends see each other's names (the player name), so the code should be shared only with people the child knows. There is no chat.
- Each player saves their own run (`online: true`); the half-right rule applies to each player.

Test: `tests/e2e_dungeon_online.py` (three tabs clear a raid; then a friend closes their tab and the computer takes over).

## Balance (simulated, teams of regular buddies, 3,000 runs each)

Win rate (average rounds) by accuracy, team size and difficulty. Difficulty also raises the question level, so real accuracy drops at Hard and Expert. Expert is meant to need about 80% accuracy.

| Accuracy | Team | Easy | Hard | Expert |
|---|---|---|---|---|
| 60% | 3 | 86% | 21% | 3% |
| 70% | 2 | 94% | 47% | 35% |
| 70% | 3 | 99% | 68% | 25% |
| 70% | 5 | 100% | 92% | 87% |
| 80% | 2 | 100% | 84% | 74% |
| 80% | 3 | 100% | 97% | 70% |
| 80% | 5 | 100% | 100% | 100% |

## Saved data

Runs are stored in localStorage `mq_dungeons` (synced to the cloud like battles): `{id, kid, ts, date, sid, tier, lv, result: 'win'|'lose'|'carried', forfeit, online, n, rounds, correct, answered, char}`.
