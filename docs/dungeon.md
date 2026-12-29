# Dungeon raids

A team of 1 to 5 fights one boss together. Rules engine: `src/dungeon.js` (no DOM; it reuses the battle characters and skills from `src/battle.js`). UI: `src/app.html` (search for "dungeon raids"). Test: `tests/e2e_dungeon.py`.

Keep the tables here in sync with the numbers in `DG` and `DG_TIERS`.

## Dungeons

Every visible subject has five dungeons, one per difficulty (11 subjects, 55 dungeons). Bosses use 3 art templates (slime, golem, dragon) in the subject's colour; names are in `DG_BOSSES`.

| Difficulty | Questions | Boss HP | Boss hit | Fury | Special move | Special moves, in order |
|---|---|---|---|---|---|---|
| 1 Easy | ★ | 140 × team size | 8 | up to +30% | every 4 rounds | Ground Smash, Crushing Blow |
| 2 Hard | ★ + 1 | 190 × team size | 9 | up to +40% | every 3 rounds | Ground Smash, Life Drain, Curse |
| 3 Expert | ★ + 2 | 140 × team size | 11 | up to +50% | every 3 rounds | Curse, Ground Smash, Rock Shield, Crushing Blow; Twin Strike (teams of 3+); phase 2 |
| 4 Master | ★ + 2 | 158 × team size | 12 | up to +60% | every 3 rounds | Ground Smash, Curse, Crushing Blow, Life Drain, Silence; Twin Strike; phase 2 |
| 5 Legend | ★ + 3 | 162 × team size | 13 | up to +70% | every 3 rounds | Ground Smash, Crushing Blow, Curse, Life Drain, Silence, Ground Smash; Twin Strike; phase 2 |
| 6+ Mythic 1, 2, 3... | ★ + 3 | Legend × (1 + 3% per step) | 13 + 1 per 3 steps | +2% fury per step (max 95%) | every 3 rounds | as Legend |

Past Legend the ladder never ends (`dgT` in `src/dungeon.js`, `DG_MYTHIC`): clearing Mythic n opens Mythic n+1. Mythic bosses are the dragon with a gold glow. Coins and XP for a win grow with the difficulty up to Mythic 3 (15 × 8 coins), then stay. Simulated wins for a team of 3 at 90% right: Expert 75%, Legend 46%, Mythic 1 34%, Mythic 3 24%, Mythic 5 15%, Mythic 10 4%.

**Team size**: boss HP is the table value × team size, plus 5% for every member beyond 3 (bigger teams share the boss's hits and heal each other).

**Team Combo**: when at least 2 members are standing and every standing member answers right in the same round, all of that round's hits do +20% damage (Team Captain's aura adds 15% more).

**Fury**: the boss hits harder as it loses HP: hit × (1 + fury × share of HP lost). The HUD shows its current hit (⚔), and it shouts when it passes 50% and 75% lost. Master and Legend bosses are darker versions of the Expert boss ("Shadow …", "Legendary …").

- Each difficulty opens after you clear the one before it in that subject.
- Question level: each player answers their own questions. the Questions column is relative to the player's ★ level for the subject (the same default as battles), never above the subject's top level for that player. Challenge questions are one level higher.
- Every question has a time limit (15 seconds, 10 after Hurry Up). In dungeons and battles the clock starts as soon as the question is on screen; questions you have to listen to (spelling, ear training) start it after the sound plays.
- A run counts as a clear only if the team beats the boss and the player got at least half of their own answers right (stored as `carried` otherwise), so a child cannot just let the computer teammates win.

## A round

Every round each team member answers their own question (15 seconds; 10 after Hurry Up). Then, in this order:

1. Every member who answered right hits the boss: the normal hit or challenge hit of their character type, as in battles (crits and "next hit ×2" too). A boss shield soaks up damage first.
2. A wrong answer or running out of time costs that member 5 HP.
3. A right challenge answer fires the member's skill, unless the boss used Silence last round.
4. The boss acts. On its special-move rounds (every 4th round on Easy, every 3rd on the others) it uses its next special move; otherwise it hits one random standing member (two on Expert with 3+ players).
5. Ongoing effects tick: poison on the boss, Curse on members, team auras.
6. Anyone at 0 HP is knocked out. The run ends when the boss is at 0 (win), everyone is knocked out (lose), or after 15 rounds (lose).

Knocked-out members keep answering: 2 right in a row brings them back with 30 HP.

The HUD always shows the boss's next special move and how many rounds away it is.

## Boss special moves

| Move | Effect |
|---|---|
| Crushing Blow | Instead of the normal hit: hits the standing member with the least HP for 2.6 × the boss hit |
| Ground Smash | Instead of the normal hit: hits every standing member for 120% of the boss hit |
| Life Drain | Instead of the normal hit: hits one member; the boss heals 2 × the damage dealt |
| Rock Shield | Normal hit, then a shield that soaks up the next 15 damage per team member |
| Curse | Normal hit; every standing member loses 6 HP a round for 3 rounds (a cleanse removes it) |
| Regenerate | Normal hit; the boss heals 15% of its HP (not in any cycle now) |
| Hurry Up | Normal hit; next round everyone gets only 10 seconds |
| Silence | Normal hit; next round no skills can fire |
| Twin Strike (Expert and up, teams of 3+) | Normal hits land on 2 different members |

## Skills in a dungeon

Battle skills are reused, and they cost energy like in battles (see docs/battle.md, "Energy, skills and ultimates"): tap the skill (⚡3) or ultimate (⚡8) before answering, answer right to fire it. Skills and ultimates fire before the boss acts; Silence stops them without cost. Ultimates are listed in docs/battle.md. Only the three team characters' skills (Battle Song, Blessing, Starfall) reach the whole team; every other heal, shield or cleanse goes to **one** member the caster picks (themselves included). The pick screen shows each standing teammate with their HP; after 8 seconds (or for computer teammates) it goes to the member with the lowest share of HP. Self-only skills (Soul Steal, Rebirth, Meteor Boost, Wild Magic, Power Up, Magma Armor) never ask.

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

| Team Captain | Clear any dungeon online with at least one friend | Steady · Valor | Aura: Team Combo +15% more (+35% in all) |

Auras of the same kind do not stack (the strongest one counts).

## Solo play

Solo raids put the player with 2 computer teammates (random regular buddies). Their accuracy follows the player's recent scores at that subject and level, like the battle bot.

## Online team raids

Room code only (no random matching), 2 to 5 players. Code in `src/app.html` ("online team raids"), transport `netChannel` from `src/online.js` on channel `bb-dg-NNNN` (`?bbnet=local` for tests).

- The host makes a room from the dungeon sheet; the subject and difficulty selected there are used. The host may pick only difficulties they have opened; friends can join any raid.
- Each player answers at their own level for that subject and difficulty.
- The host runs the rules. Players send `{k:'ans', r, id, ok, ch}` for each round. When every player still in the room has answered (or 45 seconds after the host answered), the host resolves the round and sends `{k:'res', r, ev, ans, st}`. Everyone shows the same events and takes the host's state.
- The host also puts the start message in its presence, so a player who missed the `start` broadcast still begins.
- Lost messages: while waiting for a round's result, a player re-sends their answer every 3 seconds; when the host gets an answer for a round it has already resolved, it re-sends that round's result (the last 4 are kept). A result that arrives before the player has answered is kept until they answer.
- Online, everyone moves on to the next round by themselves 3.5 seconds after the round's animations, so nobody holds the team up on the result screen. Teammates who have not answered yet show ⏳ on their picture, those who have show ✓.
- A player who is gone from the room for 15 seconds (or sends `bye`) is played by the computer for the rest of the raid. If the host leaves, the first remaining player in team order becomes the host (`{k:'host', id}`), using their copy of the latest state, and the raid goes on. If two players both take over, the one earlier in team order wins.
- Tests: `?bbnet=local&bbloss=0.2` drops 20% of game messages and delays the rest (`BB_EXTRA='&bbloss=0.2' python3 tests/e2e_dungeon_online.py`).
- An answer that arrives after the host has resolved the round counts as a miss.
- Friends see each other's names (the player name), so the code should be shared only with people the child knows. There is no chat.
- Each player saves their own run (`online: true`); the half-right rule applies to each player.

Test: `tests/e2e_dungeon_online.py` (three tabs clear a raid; a friend closes their tab and the computer takes over; the host closes their tab and the next player takes over).

## Balance (simulated, teams of 3 regular buddies, random characters and subjects, computer players, 2,000 runs each)

Bosses use fewer special moves, but each hits harder, and boss HP went up (kids found raids too easy).

| Accuracy | Easy | Hard | Expert | Master | Legend |
|---|---|---|---|---|---|
| 70% | 67% | 13% | 7% | 3% | 2% |
| 80% | 94% | 47% | 32% | 20% | 12% |
| 90% | 100% | 86% | 75% | 59% | 47% |

Adventure region bosses use difficulty 3 at 70% HP.

Teams of 2 are spared Twin Strike, which is why they can beat teams of 3 at the top difficulties.

## Saved data

Runs are stored in localStorage `mq_dungeons` (synced to the cloud like battles): `{id, kid, ts, date, sid, tier, lv, result: 'win'|'lose'|'carried', forfeit, online, n, rounds, correct, answered, char}`.

## Boss elements

| Subject | Boss element |
|---|---|
| math, biz, sight | ⚡ Thunder |
| zh, ear | 🌙 Dark |
| spell, fr, piano | 💧 Water |
| jp, geo | 🌿 Wood |
| sci, theory | 🔥 Fire |

Member hits on the boss and the boss's hits on members use the element matchups from `docs/battle.md` (×1.25 strong, ×0.85 weak). The raid sheet says whether your buddy is strong or weak against the boss.
Ultimates in raids get their element's extra: fire burns the boss (4 × 3 rounds), water heals the whole team 8 more, wood gives the caster thorns, thunder stuns the boss 50% of the time, dark weakens the boss (3 for 2 rounds).

## Phase 2 and Question Storm

Difficulty 3 and up: when the boss first drops to half HP it enters phase 2 (`DG_PHASE`). It heals 15% of its HP, shakes off burn, weaken, freeze and its own shield, its hit goes up by 3, and it calls a Question Storm for the next round: everyone gets 8 seconds instead of 15, and team hits that round do ×1.5.

## Combo skills

When two or more members unleash a skill or ultimate in the same round and answer right, the first two casters' elements make a combo skill (`DG_TCOMBO`):

| Elements | Combo | Effect |
|---|---|---|
| 🔥 + ⚡ | Thunder Blaze | +18 damage |
| 💧 + 🌿 | Bloom Tide | whole team +12 HP |
| 🔥 + 🌿 | Wildfire | burns the boss 6 × 3 rounds |
| ⚡ + 💧 | Storm Surge | boss skips its next attack, +6 damage |
| 🔥 + 💧 | Steam Burst | +12 damage, clears curses |
| ⚡ + 🌿 | Lightning Grove | whole team shielded (1 hit) |
| 🌙 + any other | Shadow Pact | weakens the boss 4 × 2 rounds, +8 damage |
| same element | Twin Power | +15 damage |

Each extra caster beyond two adds 5 damage. If two or more casters used ultimates: Ultimate Fusion, +20 damage. This is separate from Team Combo (everyone right, +20% hits).
About one combo skill per raid happens with computer players (see the balance table above for win rates).
