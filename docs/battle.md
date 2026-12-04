# Battle mode (对战)

Status: **phase 1 = battle the computer** (shipped). Phase 2 = live battles between players (room code, then random matching), built with Supabase together with sign-in.

Code: rules engine in `src/battle.js` (pure logic, no DOM; also loads in Node for simulations), UI in `src/app.html` (search for "battle vs the computer").

## Round flow (synchronous rounds)

- Both players answer **their own** question at the same time, from **their own level**. Default level = the player's star level (school grade + 2 for kids). Before a battle each player may go one level up or down.
- 15 seconds per question. When both have answered (or time is up) the round resolves, then both see the explanation and tap **Next round**.
- **Right:** hit the opponent (amount depends on the character type, normally 5).
- **Wrong or too slow:** lose 3 HP yourself (shields do not block this).
- **3 right in a row:** your next question is a **challenge question** from one level higher. Right: hit for 10 plus your character's bonus, and your skill fires. The streak then resets, right or wrong.
- 100 HP each (tanks 110, Robo Titan 120). First to 0 loses. If both reach 0 in the same round, the one with more HP left wins; equal is a draw.

### Resolution order (both players treated the same)

1. Work out each hit from the **start-of-round** state (double damage, weaken, freeze, critical roll).
2. Hits land: a shield blocks one hit; reflect sends one hit back.
3. Wrong answers cost 3 HP.
4. Ongoing effects tick: poison/burn damage, then weaken / freeze / time-squeeze counters go down.
5. Challenge skills fire. New effects start **next round**, so who is "player A" never matters.
6. Phoenix rebirth check.

## Character types

| Type | HP | Normal hit |
|---|---|---|
| Steady 稳定型 | 100 | 5 |
| Burst 爆发型 | 100 | 3-8 random |
| Critical 暴击型 | 100 | 5, 20% chance of double |
| Tank 坦克型 | 110 | 4 |

## Characters and skills

Skills fire on a correct challenge answer. Starters are weak, regular characters medium, secret characters strong.

| Character | Tier | Type | Skill |
|---|---|---|---|
| Dino 小恐龙 | Starter (boy) | Steady | Stomp: challenge hit +3 |
| Robot 机器人 | Starter (boy) | Steady | Quick Fix: heal 5 |
| Leo | Starter (boy) | Steady | Dazzle: foe hits 2 less for 2 rounds |
| Bunny 小兔子 | Starter (girl) | Steady | Carrot Snack: heal 5 |
| Kitty 小猫咪 | Starter (girl) | Steady | Scratch: challenge hit +3 |
| Mia | Starter (girl) | Steady | Sip: heal 3 |
| Panda 熊猫 | Regular | Tank | Bamboo: heal 10 |
| Penguin 企鹅 | Regular | Steady | Chill: challenge hit +2, foe has 10 s for 2 rounds |
| Max | Regular | Steady | Power Up: next hit double |
| Zoe | Regular | Burst | Poison: foe -2 HP per round for 3 rounds |
| Dad 爸爸 | Regular | Tank | Shield: block next hit, heal 4 |
| Mom 妈妈 | Regular | Steady | Caring Hug: heal 6, remove bad effects |
| Galaxy Ghost 星空幽灵 | Secret | Burst | Soul Steal: challenge hit +4, heal 8 |
| Space Alien 太空外星人 | Secret | Critical | Shrink Ray: foe hits 3 less for 3 rounds, 10 s for 2 rounds |
| Golden Dragon 金龙 | Secret | Burst | Dragon Fire: challenge hit +5, foe burns 3 per round for 3 rounds |
| Shadow Ninja 影子忍者 | Secret | Critical | Shadow Clone: block the next 2 hits |
| Lava Monster 熔岩怪 | Secret | Tank | Magma Armor: reflect next hit, foe burns 2 per round for 3 rounds |
| Fire Phoenix 火凤凰 | Secret | Steady | Rebirth: heal 10; once per battle come back with 20 HP |
| Frost Wolf 冰霜狼 | Secret | Critical | Frost Bite: challenge hit +3, foe's next hit does 0 |
| Robo Titan 机甲泰坦 | Secret | Tank (120 HP) | Fortress: challenge hit +5, block next hit |
| Star Wizard 星空法师 | Secret | Burst | Wild Magic: random: double next hit, heal 15, freeze, or poison 3 x3 |
| Rainbow Unicorn 彩虹独角兽 | Secret | Steady | Rainbow Shine: heal 12, remove bad effects, block next hit |

Stacking: the same effect does not stack; it keeps the stronger value and the longer duration.

### Balance check

`node` simulation, 3,000 battles per pairing vs the three starters, both sides 75% accurate (re-run after any change):

- Starters 46-52% win rate, regular 45-60%, secret 64-79%.
- Accuracy matters more than the character: an 80%-accurate player beats a 70%-accurate one about 73% of the time.
- Average battle: about 19 rounds (4-5 minutes).

## Starting characters

When a player is added they pick boy or girl and get one starter at random: boy → Dino / Robot / Leo, girl → Bunny / Kitty / Mia (grown-ups: Dad / Mom). Other regular characters unlock as before (each perfect round unlocks one at random).

## Secret characters (10)

Shown as "???" with no hint. Existing five unlock from practice rounds; five new ones unlock from battles:

| Secret | How to unlock |
|---|---|
| Galaxy Ghost | 10/10 in the anime bonus round |
| Space Alien | 3 perfect rounds in one day |
| Golden Dragon | 10 perfect rounds in total |
| Shadow Ninja | a perfect round in under 90 seconds |
| Lava Monster | 5 perfect rounds in a row |
| Fire Phoenix | win 5 battles |
| Frost Wolf | win 10 battles |
| Robo Titan | win 25 battles |
| Star Wizard | win a battle one level above your usual level |
| Rainbow Unicorn | win a battle with 80 HP or more left |

## Computer opponent

- Labelled "Computer" everywhere; never pretends to be a person.
- Character: a random regular or starter character (not the player's own).
- Accuracy: the player's average over their last 10 practice rounds at that subject and level, plus or minus 5%, clamped to 35-95%. New players: 70%. Challenge questions -10%; under a time squeeze -10%.
- Answer time: 4-12 s (challenge 6-14 s); slower than the time limit counts as wrong.
- It does not really solve the question; the engine decides right or wrong from the accuracy, so it works for every subject.

## Leaving and disconnects

- Tapping Stop twice ("Give up?") = loss.
- Live battles (phase 2): if a player disconnects the battle pauses; back within **30 s** continues; otherwise it is a loss. At most 2 disconnects per battle; the 3rd is a loss. If both disconnect, the battle is void.

## Rewards (no money)

- +1 point per right answer, +2 extra per right challenge answer, +10 for a win, +10 for the first win of the day.
- Trophies by wins: Bronze 1, Silver 10, Gold 25, Diamond 50.
- Five secret characters unlock only from battles (above).
- After a win the result screen suggests a rematch one level up; after 2 losses in a row at a level it suggests one level down.
- No public leaderboard with strangers; battle stats show on the player's Scores page.

## Phase 2: live battles (planned)

- Supabase Realtime channel per battle; both clients send `{round, ok, ch}`; the round resolves when both arrive or the timer ends. To prevent cheating, answer checking should move server-side (Edge Function) once there are strangers.
- Room code first (family and friends), then random matching with a 15 s wait before falling back to the computer.
- Safety: no chat; names from a preset list; only nickname and avatar are shown.
