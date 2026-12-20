# Battle mode (对战)

Status: **phase 1 = battle the computer** (shipped). Phase 2 = live battles between players (room code, then random matching), built with Supabase together with sign-in.

Code: rules engine in `src/battle.js` (pure logic, no DOM; also loads in Node for simulations), UI in `src/app.html` (search for "battle vs the computer").

## Round flow (synchronous rounds)

- Both players answer **their own** question at the same time, from **their own level**. Default level = the player's star level (school grade + 2 for kids). Before a battle each player may go one level up or down.
- 15 seconds per question. When both have answered (or time is up) the round resolves, then both see the explanation and tap **Next round**.
- **Right:** hit the opponent (about 10, depending on the character type; every hit varies a little).
- **Wrong or too slow:** lose 6 HP yourself (shields do not block this).
- **3 right in a row:** your next question is a **challenge question** from one level higher. Right: hit for 18-22 plus your character's bonus, and your skill fires. The streak then resets, right or wrong.
- 100 HP each (tanks 120, Robo Titan 140). A battle takes about 10 rounds (2-3 minutes). First to 0 loses. If both reach 0 in the same round, the one with more HP left wins; equal is a draw.

### Resolution order (both players treated the same)

1. Work out each hit from the **start-of-round** state (double damage, weaken, freeze, critical roll).
2. Hits land: a shield blocks one hit; reflect sends one hit back.
3. Wrong answers cost 6 HP.
4. Ongoing effects tick: poison/burn damage, then weaken / freeze / time-squeeze counters go down.
5. Challenge skills fire. New effects start **next round**, so who is "player A" never matters.
6. Phoenix rebirth check.

## Character types

| Type | HP | Normal hit |
|---|---|---|
| Steady 稳定型 | 100 | 9-11 |
| Burst 爆发型 | 100 | 6-16 |
| Critical 暴击型 | 100 | 9-11, 20% chance of double |
| Tank 坦克型 | 120 | 7-9 |

## Characters and skills

Skills fire on a correct challenge answer. Starters are weak, regular characters medium, secret characters strong.

| Character | Tier | Type | Skill |
|---|---|---|---|
| Dino 小恐龙 | Starter (boy) | Steady | Stomp: challenge hit +6 |
| Robot 机器人 | Starter (boy) | Steady | Quick Fix: heal 8-12 |
| Leo | Starter (boy) | Steady | Dazzle: foe hits 4 less for 2 rounds |
| Bunny 小兔子 | Starter (girl) | Steady | Carrot Snack: heal 8-12 |
| Kitty 小猫咪 | Starter (girl) | Steady | Scratch: challenge hit +6 |
| Mia | Starter (girl) | Steady | Sip: heal 5-7 |
| Panda 熊猫 | Regular | Tank | Bamboo: heal 16-24 |
| Penguin 企鹅 | Regular | Steady | Chill: challenge hit +4, foe has 10 s for 2 rounds |
| Max | Regular | Steady | Power Up: next hit double |
| Zoe | Regular | Burst | Poison: foe -5 HP per round for 3 rounds |
| Dad 爸爸 | Regular | Tank | Shield: block next hit, heal 8 |
| Mom 妈妈 | Regular | Steady | Caring Hug: heal 12, remove bad effects |
| Galaxy Ghost 星空幽灵 | Secret | Burst | Soul Steal: challenge hit +8, heal 15 |
| Space Alien 太空外星人 | Secret | Critical | Shrink Ray: foe hits 5 less for 3 rounds, 10 s for 2 rounds |
| Golden Dragon 金龙 | Secret | Burst | Dragon Fire: challenge hit +10, foe burns 6 per round for 3 rounds |
| Shadow Ninja 影子忍者 | Secret | Critical | Shadow Clone: block the next 2 hits |
| Lava Monster 熔岩怪 | Secret | Tank | Magma Armor: reflect next hit, foe burns 4 per round for 3 rounds |
| Fire Phoenix 火凤凰 | Secret | Steady | Rebirth: heal 15; once per battle come back with 20 HP |
| Frost Wolf 冰霜狼 | Secret | Critical | Frost Bite: challenge hit +6, foe's next hit does 0 |
| Robo Titan 机甲泰坦 | Secret | Tank (140 HP) | Fortress: challenge hit +10, block next hit |
| Star Wizard 星空法师 | Secret | Burst | Wild Magic: random: double next hit, heal 30, freeze, or poison 6 x3 |
| Rainbow Unicorn 彩虹独角兽 | Secret | Steady | Rainbow Shine: heal 24, remove bad effects, block next hit |
| Brave Knight 勇敢骑士 | Secret (medium skill) | Steady | Valor: challenge hit +4, block next hit |
| Lightning Fox 闪电狐 | Secret | Critical | Thunder Dash: challenge hit +8, foe has 10 s for 2 rounds |
| Comet Kid 彗星小子 | Secret | Burst | Meteor Boost: next hit double, heal 10 |

Stacking: the same effect does not stack; it keeps the stronger value and the longer duration.

### Balance check

`node` simulation, 3,000 battles per pairing vs the three starters, both sides 75% accurate (re-run after any change):

- Starters 48-50% win rate, regular 47-58%, secret 59-73%. Brave Knight about 55% (a first-win reward, so medium strength); Lightning Fox about 65%; Comet Kid about 63%.
- Accuracy matters more than the character: an 80%-accurate player beats a 70%-accurate one about 68% of the time.
- Average battle: about 9.5 rounds (2-3 minutes).

## Starting characters

When a player is added they pick boy or girl and get one starter at random: boy → Dino / Robot / Leo, girl → Bunny / Kitty / Mia (grown-ups: Dad / Mom). Other regular characters unlock at random, one for each perfect round. Battle wins do not hand out random characters; each battle character has its own goal (table below). The battle setup and result screens list the next battle goals.

## Secret characters (13)

Shown as "???" (dark silhouette). Tapping one shows its stats, skill and how to unlock it. Five unlock from practice rounds; eight unlock from battles:

| Secret | How to unlock |
|---|---|
| Galaxy Ghost | 10/10 in a secret realm (Anime or Game) |
| Space Alien | 3 perfect rounds in one day |
| Golden Dragon | 10 perfect rounds in total |
| Shadow Ninja | a perfect round in under 90 seconds |
| Lava Monster | 5 perfect rounds in a row |
| Fire Phoenix | win 5 battles |
| Frost Wolf | win 10 battles |
| Robo Titan | win 25 battles |
| Star Wizard | win a battle one level above your usual level |
| Rainbow Unicorn | win a battle with 80 HP or more left |
| Brave Knight | win your first battle |
| Lightning Fox | win 3 battles in a row (a loss or draw resets the run) |
| Comet Kid | win an online battle against a real player (not by the other player leaving) |

## Computer opponent

- Labelled "Computer" everywhere; never pretends to be a person.
- Character: a random regular or starter character (not the player's own).
- Accuracy: the player's average over their last 10 practice rounds at that subject and level, plus or minus 5%, clamped to 35-95%. New players: 70%. Challenge questions -10%; under a time squeeze -10%.
- Answer time: 4-12 s (challenge 6-14 s); slower than the time limit counts as wrong.
- It does not really solve the question; the engine decides right or wrong from the accuracy, so it works for every subject.

## Leaving and disconnects

- Tapping Stop twice ("Give up?") = loss.
- Live battles (phase 2): if a player disconnects the battle pauses; back within **30 s** continues; otherwise it is a loss. At most 2 disconnects per battle; the 3rd is a loss. If both disconnect, the battle is void.

## Screen

In a battle both characters stand in the middle, facing each other with a big VS between them, each with name, HP bar and effect icons; the question sits below. Attacks fly between them.

## Rewards (no money)

- +1 point per right answer, +2 extra per right challenge answer, +10 for a win, +10 for the first win of the day.
- Trophies by wins: Bronze 1, Silver 10, Gold 25, Diamond 50.
- Five secret characters unlock only from battles (above).
- After a win the result screen suggests a rematch one level up; after 2 losses in a row at a level it suggests one level down.
- Points, wins and trophy show on the home screen under the Battle button, in the battle setup, and on the Scores page.
- No public leaderboard with strangers.

## Phase 2: live battles (planned)

- Supabase Realtime channel per battle; both clients send `{round, ok, ch}`; the round resolves when both arrive or the timer ends. To prevent cheating, answer checking should move server-side (Edge Function) once there are strangers.
- Room code first (family and friends), then random matching with a 15 s wait before falling back to the computer.
- Safety: no chat; names from a preset list; only nickname and avatar are shown.

## Seeing characters and skills

- Home: tap your own buddy again (or "ⓘ My skill"), or tap any locked buddy, to open a card with HP, normal hit range, crit chance, challenge hit, skill effect and when it fires. In a battle, tap either fighter for the same card.
- When a skill fires, a full-screen cut-in (1.5 s) shows the character, skill name and exactly what it did (for example "+18 HP", "Foe −5 HP a round, 3 rounds"), coloured by kind: green heal, purple weaken, gold boost, red attack. The engine's `skill` event carries `heal`, `bonus` and `eff` (the list of effects applied) for this.
- Wild Magic picks one of its four spells with 25% chance each.

## Online battles (real players)

- Home has one "⚔ Battle" button; the sheet switches between "vs Computer" and "vs Real player". Three ways to start: random match, make a room (4-digit code), or join with a code.
- Each player answers questions at their own subject and level; rules, HP, skills, rewards and unlocks are the same as against the computer. Online results are saved with `online: true`.
- Privacy: in random matches a player shows up only as their buddy's name; with a room code the player's name is shown. There is no chat. Names from the other side are always written with `textContent` or `esc()`.
- Transport: Supabase Realtime broadcast + presence on public channels (`src/online.js`; client bundle vendored at `public/vendor/supabase.js`, loaded only when you open online play). No database tables. The publishable key in `online.js` is meant to be public.
- Random matching happens inside the lobby channel: waiting players (presence `want:'random'`) are paired in order of arrival; the pair re-marks presence as `want:'pair'` with a shared room id and plays on in the lobby channel, tagging every message with that room id so other pairs ignore it. No channel switching (switching channels right after pairing was unreliable on the live server). The waiting screen shows how many players are waiting.
- Lockstep: each round both sides send `{k:'ans', r, ok, ch}`. Both screens run `btResolve` with the host as side `a` and the same seeded random numbers (`netRng(room, round)`), so they agree without a server. The guest swaps `a`/`b` in the events for display.
- Leaving: "Stop" sends `bye` and counts as a loss; the other player wins at once. If the other player disappears from presence, a 30 s countdown starts; if they come back, play continues; otherwise you win.
- Testing: `?bbnet=local` swaps Supabase for a BroadcastChannel transport, so two tabs of one browser can play each other.

## Energy, skills and ultimates

Rules live in `src/battle.js` (`BT.EN_*`, `BT_ULTS`, `btResolve`) and are shared by battles and dungeons.

- **Energy ⚡** (0 to 10): a right answer gives +1; a fast right answer gives +1 more; a right challenge answer gives +2 more.
  - Fast means under 40% of the time limit.
  - In battles the fast bonus only counts when the battle level is at or above the player's grade level (★), so picking easy levels does not farm it. Dungeon levels are always ★ or harder.
- **Skill** (⚡3) and **ultimate** (⚡8): tap one before answering (the skill bar under the question; tap again to cancel).
  - Answer right: it fires this round, **before** any hits, so shields, heals and freezes count at once. Its bonus damage is added to your hit.
  - Answer wrong: it fizzles and half its cost is lost.
- Challenge questions (3 right in a row) no longer fire the skill; they hit for 18 to 22 and give +2 ⚡.
- Ultimates (one per character type):

| Type | Ultimate | Effect (battle) | Effect (dungeon) |
|---|---|---|---|
| Steady | Second Wind | heal 25, cleanse, next hit ×2 | whole team heals 20 and is cleansed; caster's next hit ×2 |
| Burst | Mega Blast | +30 damage | +30 damage and breaks the boss's Rock Shield |
| Critical | Triple Strike | 3 extra strikes of 8, each 50% ×2 | same, on the boss |
| Tank | Iron Fortress | block the next 2 hits, heal 10 | whole team heals 10 and blocks 1 hit (caster 2) |

- The computer (and computer teammates) arms its ultimate at ⚡8 most of the time. It arms a healing skill when below 60% HP, and other skills about half the time.
- Online battles send `{k:'ans', r, ok, ch, fast, use}`; both sides resolve with the same inputs.
- Simulated (bot vs bot, 75% accuracy): battles last about 8 to 14 rounds.

## Elements

Every character has an element (`BT_CHAR_EL`). 🔥 Fire beats 🌿 Wood, Wood beats 💧 Water, Water beats Fire; ⚡ Thunder and 🌙 Dark beat each other.

| Matchup | Hits (normal, challenge and skill/ultimate bonus) |
|---|---|
| strong | ×1.25 (real-player battles ×1.12) |
| weak | ×0.85 (real-player battles ×0.92) |

Fire: leo, dragon, lava, phoenix, comet, chef, captain. Wood: dino, bunny, panda, mom, titan, abacus, scout, bard. Water: mia, penguin, dad, wolf, unicorn, quill, turtle, cleric, brush, samurai, maestro. Thunder: robot, max, alien, wizard, knight, fox, pi, sage, tycoon, drummer. Dark: cat, zoe, ghost, ninja, owl, chemist, pianist.
A strong or weak hit shows "Super effective!" or "Not very effective". The element is on every character card and next to names in the HUD.

## Signature ultimates

Every character's ultimate has its own name (`BT_SIG`, for example dragon "Dragon Breath"). It does its type's ultimate (table above) plus an extra by element (`BT_RIDER`):

| Element | Extra |
|---|---|
| 🔥 Fire | burns the foe: 4 a round for 3 rounds |
| 💧 Water | heals 12 more |
| 🌿 Wood | thorns: the next hit on you bounces back |
| ⚡ Thunder | 50% chance to stun: the foe's next hit does nothing |
| 🌙 Dark | weakens the foe: their hits do 4 less for 2 rounds |

Online battles and raids: coins and XP ×1.5, and the first online game each day adds a bonus chest (20 coins + an item). See `docs/rewards.md`.
