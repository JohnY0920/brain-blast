# Home page

`public/home/index.html` is the public home page at https://brainblast.online/home/ (a standalone page, no app code).
New visitors (no players on this device) who open brainblast.online on the live site or a *.vercel.app preview are
sent there (`LAND_ON`, `location.replace('/home/')` at start-up in `src/app.html`). Local copies and CI only do this
with `?bblanding`; `?bbtest` never does. A family with players always lands in the game.

Links back into the app:
- `/?start=1` (Start free) opens Add a player; `/?signin=1` opens Settings at the cloud save box (`landArrive`).
  Both remove their query parameter from the address afterwards.
- The parent area (behind the PIN) links to `/home/?from=parent#custom`, so tickets record `src = parent`.
- If the family is signed in on the device (`bb-auth` in localStorage, not expired), the form sends the session token;
  `bb_submit_request` accepts the ticket only from active/trialing/past_due members (`members_only` otherwise) and stores
  `uid`. Signed out, an expired session or a non-member gets a message with a link to sign in and join.
- The "Free to practise. Members see more." section (`#membership`) lists what is free and what the membership adds;
  keep it true to the app (no price shown until Stripe is live).

## Content (parent-facing)
Positioning: one bilingual app for every subject a child practises (K to grade 8), not only Chinese and music.
Hero: "Every subject your child practises, in one bilingual app", the subject list, per-child levels, accuracy per
subject, mistake review, and a question card with real items from the banks tagged with grade or RCM level (`Q` in
the page script; keep them true to the banks and docs/music-rcm.md). Then: "A look inside" (navy band, six real
practice screenshots `public/landing/q_*.webp`: math, Chinese characters, music theory, science, geography, French;
swipeable on phones), the 15 subjects with what each covers and its basis, "Missing a subject? Tell us" (request
ticket form plus "Practice from your own topic", marked Membership · coming soon), parent controls with a parent area
screenshot (`q_report.webp`), one small block on the game side, FAQ, closing call to action, footer.
Screenshots are taken from a local build with a grade 4 test player named Mia who uses the Mia character, not an animal buddy (Playwright, 390x760 at 2x, saved as 780x1520 webp). The link preview `og.jpg` shows the battle shot in a phone frame.

Only claim what is true: music follows RCM levels; Chinese characters are based on 部编版 grade lists; science is
built around Ontario science topics; math and spelling are set by grade; pinyin, measure words, French and Japanese
are levelled, not mapped to an exam.

## Request tickets
The form calls the Supabase function `bb_submit_request` (SQL in `docs/requests.sql`, run once in the SQL editor),
which stores a row in `bb_requests` (subject, grade, details, optional email, language, source, random device id,
status `new`/`planned`/`in_progress`/`done`/`declined`, note) and returns the ticket number shown to the parent.
The table has no public read access; tickets are read and updated in the Supabase dashboard. Limits: 5 per device
and 200 in total per day.

## Look
Figtree (self-hosted `public/fonts/figtree-*`, OFL), ink navy `#14213d` on white, blue `#1f7ae0` for actions,
sunshine `#ffcf3a` only for small markers. English first; the EN / 中文 switch saves `mq_lang` (shared with the app).
Images: `public/landing/battle.webp`, `map.webp`, `kart.webp`, link preview `public/landing/og.jpg`.

Test: `tests/e2e_landing.py`.

## Subject pages (`/learn/`)

Static pages for search engines and for sharing with teachers, built by `python3 tools/build_learn.py` (writes
`public/learn/*/index.html`, `public/sitemap.xml`, `public/robots.txt`; edit the script, not the HTML):
`/learn/` (index), `/learn/rcm-music-theory/`, `/learn/math-practice/`, `/learn/chinese-characters/`, `/learn/french-for-kids/`.
Each has an English body, a Chinese section, FAQ structured data, and "Try it free" → `/?start=1&src=seo-<slug>` (the
source tag shows up in `bb_sessions.src`). Sample questions on the pages were copied from what the generators produce;
levels and topics come from `SUBJ`/`TYPES` and `docs/music-rcm.md`. The RCM page says the questions are not official RCM
material. Linked from the home page footer ("Subjects"). Test: `tests/e2e_landing.py`.

## RCM page (/rcm/)
`public/rcm/index.html` is the page for piano families and the target of teacher links and ads (links in
`docs/go-to-market.md`, "Tagged links"). Same look as `/home/`. Content: hero ("Piano theory, ear training and sight
reading your child will practise on their own"), a sample card with real sound (`Q` in the page script: sampled notes
from `/piano/notes/` pitch-shifted like the app, and the `elise` piano masters clip; keep answers true to
`docs/music-rcm.md`), the four music subjects with four screenshots (`public/landing/r_ear|r_sight|r_piano.webp`,
`q_theory.webp`), what each level range covers (from `docs/music-rcm.md`), the practice check-in and exam boss
(`r_prac.webp`, `docs/practice.md`), free vs membership with the live prices, FAQ, closing call to action.
It says it is not affiliated with The Royal Conservatory. It stores the first `?src=` tag in `bb_src` (default `rcm`).
The home page's subject list links to it. Screenshots: grade 4 test player Mia, 390x760 at 2x, webp.
Test: `tests/e2e_rcm.py`.

