# Piano practice check-in and RCM exam boss

Off by default. A parent turns it on per player in the parent area → Settings → "Piano practice & RCM exam"
(`#parPiano`). Settings live in `mq_parent` `.piano[kid] = {on, goal, exam:{date, rcm, hp0}}`; the child's log in
`mq_inv` `.pr = {d:{'YYYY-MM-DD': minutes}, ex:{examDate:{'YYYY-MM-DD': best score}}}`. Both are synced. Code: the block
"piano practice check-in and RCM exam boss" in `src/app.html`; test `tests/e2e_practice.py`.

## Check-in

The home card shows a row under the quests: "Did you practise today?" → minutes 45, 60, 75, 90, 120+ (`PRAC_MINS`; the
parent's daily goal is starred). One entry per day, which can be changed the same day without new rewards. The child
logs it; nothing checks it (the parent report says so).

| Reward | Amount |
|---|---|
| Check-in | 10 coins, 10 buddy XP |
| Goal reached | +10 coins |
| Every 7 days in a row | +30 coins and a random item |

The streak counts days in a row with a check-in; an unlogged today does not break it until the day is over.

## Exam boss

With an exam date and RCM level set, the home card shows "RCM 7 exam boss · 23 days to go" with a health bar. Health =
days from the day the date was set to the exam (7 to 180, `hp0`). "Train" starts a 10-question round at the exam level
(app level RCM + 1): 4 theory, 3 ear training, 3 sight reading, shuffled (`examRound`), no timer change, no subject-level
progress. The first round of the day with 6 or more right takes one heart; more rounds that day still pay coins
(score + 10 for the hit). After the exam date (2 days) the row disappears.

## Parent report

Report tab, when switched on: days and minutes in the last 7 days, days in a row, a bar per day (green when the goal was
reached), the exam date, days to go, training rounds and hearts left.
