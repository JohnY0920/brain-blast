# Parent tools and usage stats

Code: `src/app.html` ("parent tools"). Test: `tests/e2e_parent.py`.

## Play-time tracking (`mq_usage`, synced)

- Every 15 seconds, if the page is visible and someone touched it in the last 90 seconds, 15 seconds are added to the current player's day.
- Each day records total seconds, seconds per hour of day, per subject (`menu` = home screens) and per mode (`normal` practice, `battle`, `dungeon`, `menu`).
- Shape: `{deviceId: {kidId: {"YYYY-MM-DD": {s, h:{hour:secs}, sub:{subject:secs}, m:{mode:secs}}}}}`. The device id is the local-only key `bb_dev`; it is never synced on its own.
- Each device only adds to its own bucket. The cloud merge keeps the bigger copy of each device-day, and the report adds devices up, so a child playing on two signed-in devices is counted once per device and never twice.
- Days older than 120 days are dropped.

## Parent area (Settings → 👪 Parent area)

- Protected by a 4-digit parent PIN, stored as a SHA-256 hash in `mq_parent.pin`. It keeps children out of the settings; it is not account security.
- Forgot the PIN: answer a two-digit × two-digit multiplication, then set a new PIN.
- Opened from the top bar ("Parents", `#navPar`) or Settings → Parent area; both go through the PIN.
- Four tabs (`PAR_TABS`, last tab kept in `PAR_TAB` for the page session; back from Stripe opens Membership):
  - **Report**: player chips and the report below;
  - **Settings**: player chips, limits, request a subject, privacy & data, change PIN;
  - **AI topics** (`docs/ai-topics.md`);
  - **Membership** (status, change plan or card, cancel, invoices, invite a family; `docs/membership.md`).
- Report for each player:
  - minutes today, in the last 7 days and per day;
  - a 7-day bar chart;
  - a weekday × hour heat map of the last 4 weeks;
  - minutes per subject and per mode for the last 7 days;
  - counts of practice rounds, battles and dungeon raids.
- Limits for each player:
  - daily limit: none, 15, 30, 45, 60, 90 or 120 minutes;
  - quiet hours: none, 20:00–07:00, 21:00–07:00 or 22:00–07:00.
- Switch: "Share anonymous usage stats", on by default.

## Limits

- Starting a practice round, battle or dungeon checks the current player's limit. If time is up, or it is quiet time, a lock screen appears instead.
- The lock screen also appears on the home screen when time runs out.
- During a round the game is never cut off mid-question. The player sees "5 min left" and "Time is up: finish this round", and the lock comes when they go back home or try to start again.
- From the lock screen:
  - another player whose time is not used up can take over;
  - a grown-up can enter the PIN to add 15 or 30 minutes for today, or to allow play during quiet hours today.
- Stored in `mq_parent` (synced; the newer copy wins, and extra time granted on either side is kept): `{pin, ts, stats, lim:{kidId:{min, from, to}}, extra:{kidId:{date:minutes}}, ok:{kidId:'YYYY-MM-DDq'}}`.
- Known gap: limits live in the browser, so clearing site data removes them. When signed in, they come back from the cloud on the next sync.

## Anonymous product stats (Supabase table `bb_sessions`)

- Setup: run `docs/analytics.sql` once in the Supabase SQL Editor. It holds the table, an insert-only policy and example queries for daily, weekly and monthly actives, minutes by hour of day, what they play, and returning devices.
- One row is sent when the page is hidden or closed, if the visit had at least 15 active seconds. The row holds:
  - a random device id (`bb_sdev`, different from `bb_dev` and not linked to any account);
  - start and end time and active seconds;
  - the number of players;
  - signed in or not;
  - UI language;
  - counts of rounds, battles, dungeon raids and online games.
- It never sends names, emails, account ids or answers.
- Sent only from the live site (brainblast.online or *.vercel.app), or with `?bbstats` for tests, and only while the parent switch is on.
- Read the data in the SQL Editor. The API key in the app can only insert.

## Vercel Web Analytics

- On the live site the page loads `/_vercel/insights/script.js` (page views and visitors).
- Turn it on in Vercel → project → Analytics → Enable. Until then that script returns 404, which is harmless.

## Share card

Report tab → "Share this week as a picture" (`shareCard`, free for everyone): a 1080×1350 PNG drawn on a canvas (nothing
uploaded) with the child's buddy (the page's SVG symbols drawn as an image), name, buddy level, minutes / rounds / right
answers / perfect rounds for the last 7 days, the top 3 subjects with accuracy bars, and a QR code (`src/qr.js`, vendored
qrcode-generator, MIT) of the family's invite link (or `brainblast.online/?src=share` when signed out). Opens the
system share sheet where the browser can share files, otherwise a preview with "Save picture" (press and hold on phones).
Test: `tests/e2e_parent.py`.

## Learning progress (members)

Report tab → "Learning progress" (`progressReport`, data from `mq_rounds` and `mq_wrong` on this device, synced with cloud save):
- a 30 / 90 day switch (`PAR.win`);
- totals: rounds, right answers, perfect rounds;
- per subject: rounds, highest level played, highest level with a 10/10, accuracy, a week-by-week accuracy line
  (`sparkSVG`) and a trend arrow (later half of the period minus the earlier half, in points; shown with 4+ rounds);
- strongest and needs-practice subjects (subjects with 3+ rounds);
- math by question type (types with 2+ rounds, weakest first);
- suggested next steps (`progTips`, at most 3): the hardest subject (<80%, 2+ rounds: stay at the level until 9/10),
  mistakes due for review, a subject ready to move up (90%+, 3+ rounds), and a daily-round nudge when practice is light;
  subjects with a checked free resource get a link (`LEARN_RES`: Khan Academy math/science, musictheory.net lessons and
  exercises, Seterra map games; same list as `RES` in `lib/weekly.js`);
- all saved mistakes (up to 60) with the right answer, open by default.
Non-members see a blurred preview with "See membership", which opens the Membership tab. The gate is in the page
(the data is the family's own and already on the device); it is a feature line, not a security boundary.
Test: `tests/e2e_progress.py`.

## Weekly email (members)

Report tab, under Learning progress (`weeklyHTML`): "Email a weekly report every Sunday to <account email>" switch and
"Preview this week's email".
- The switch calls `bb_set_weekly(p_on, p_lang)` (SQL `docs/weekly.sql`; members only, language from the UI) and stores
  `weekly`, `weekly_lang` on the family's `bb_members` row.
- Preview: `POST /api/weekly {action:'preview', lang}` with the session token; the server reads the family's own
  `bb_progress` with that token and returns the email HTML, shown in a sandboxed iframe.
- Sending: Vercel cron (`vercel.json`, Sundays 13:07 UTC = 8:07 Toronto) calls `GET /api/weekly` with
  `Authorization: Bearer CRON_SECRET`. `lib/weekly.js runWeekly` asks `bb_weekly_batch(MEMBER_SYNC_SECRET)` for members
  with the email on and nothing sent in 6 days (80 per run), builds each report from the cloud save (`weekStats`:
  per child minutes, rounds and right answers vs the week before, perfect rounds, per subject, the weakest subject under
  80%, mistakes saved/due, the 5 most-missed mistakes with the right answer, and up to 3 next steps from `tipsFor`
  with the same resource links as the app; adult and removed players left out) and sends it with Resend (`RESEND_API_KEY`, from
  `REPORT_FROM`, default `Brain Blast <reports@brainblast.online>`), then marks it sent (`bb_weekly_server 'sent'`).
  A failed send is not marked, so the next run tries again.
- Every email has a signed one-click unsubscribe link (`/api/weekly?off=<uid>&sig=<hmac>`, plus `List-Unsubscribe` and
  `List-Unsubscribe-Post` headers) that calls `bb_weekly_server 'off'`.
- Only families signed in to cloud save get a report, since it is built from the cloud copy.
Vercel env: `RESEND_API_KEY` (Resend, sending access for brainblast.online), `CRON_SECRET` (any long random string),
optional `REPORT_FROM`. Tests: `node tests/check_weekly.mjs`, `tests/e2e_progress.py`.

## Coins in the report

The report has a "Coins (last 7 days)" section: earned, spent, saved now, then earned by source and spent by use, from the coin ledger (`coinReport`, see `docs/rewards.md`). Time per mode was already there (practice, battles, dungeons; adventure and World Boss fights count under battles/dungeons).

## Sound log

The app still keeps the last 40 sound events on this device (`bb_audlog` in localStorage, not synced) for debugging, but
the parent area no longer shows them; developers can read the key in the browser tools.

## Privacy & data
The parent area has a **Privacy & data** section (Settings tab) with a short summary, a link to the privacy notice
(`public/privacy.html`, English and Chinese, also linked from the cloud sign-in step) and **Delete all data**
(two steps: confirm, then delete). `syncDeleteAccount()` in `src/sync.js`:
- signed in: calls `bb_delete_me()` (in `docs/supabase.sql`), which deletes the auth user; its `bb_progress` row goes
  with it (on delete cascade). If the function is not installed, it deletes the `bb_progress` row instead and the
  message says the sign-in email is still there;
- then signs out and removes every `mq_*`, `bb_*` and `bb-*` key from the device; the page reloads to the setup screen
  with a one-time note (`sessionStorage.bb_deleted`);
- if the cloud cannot be reached, nothing is deleted (not even on the device) and the parent is told to retry.
Anonymous stats and world boss hits are not linked to a family, so they are not deleted. Test: `tests/e2e_privacy.py`.
The service worker caches only `/` and `/index.html` as the app page, so opening the privacy page never replaces it.

## Removing a player

Only in the parent area (behind the PIN): Settings tab → pick the player → "Remove <name>…" → a warning that this
deletes the player's progress on every signed-in device and cannot be undone → "Remove <name>". The home screen has no
remove button, so a child cannot delete a player by tapping. `removePlayer(id)` in `src/app.html` drops the player from
`settings().guests` and adds the id to `settings().removed` (cloud save then removes it everywhere). Test:
`tests/e2e_smoke.py`.

