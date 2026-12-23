# Brain Blast

A fun quiz game for kids: math, Chinese characters, spelling, French, Japanese, science,
geography and flags, tech and business, music theory, ear training and sight reading.
Questions are read aloud, with a 20-second timer, challenge questions, unlockable buddies,
events (a secret portal to the Anime or Game Realm, a wandering merchant, holiday bosses; see `docs/events.md`), and battles against the computer (see `docs/battle.md`).

**Phase 1 (this version):** anyone can play right away. No sign-up. Players and progress are saved
in the browser on that device. Works as a PWA (add to home screen, offline after first visit).

## Run locally

```bash
node build.mjs            # builds dist/
npx serve dist -l 5173    # or: python3 -m http.server 5173 --directory dist
```

Open http://localhost:5173. Node 18+ is the only requirement; there are no npm dependencies.

## Deploy on Vercel

1. In Vercel, choose **Add New → Project → Import Git Repository** and pick this repo.
2. Leave the defaults. `vercel.json` already sets the build command (`node build.mjs`) and output (`dist`).
3. Deploy. Every push to `main` redeploys; pull requests get preview URLs.

A custom domain can be added later under **Project → Settings → Domains**.
Note: Vercel's free Hobby plan is for non-commercial personal use. Move to Pro before charging money.

## Project layout

| Path | What it is |
|---|---|
| `src/app.html` | Page, styles and game logic (UI, players, rounds, timer, effects, music, settings, history) |
| `src/core.js` | Math question generators and answer parsing |
| `src/banks.js` | Question banks: Chinese, spelling, French, Japanese, science, geography, tech and business |
| `src/music.js` | Music theory, ear training, sight reading, staff rendering, audio rendering, base anime bank (more in `src/anime_more.js`) |
| `src/symbols.part`, `src/owl.part` | SVG art for buddies and the owl host, inlined at build time |
| `public/` | Icons, web manifest, service worker |
| `build.mjs` | Inlines the art, copies files into `dist/`, stamps a cache version |
| `tests/e2e_smoke.py` | Playwright smoke test (first run, add players, settings, a full round, history, delete) |

## Chinese characters

Chinese levels 1-6 follow the 马立平中文 (Ma Liping) curriculum: each level uses that grade's full
总生字表 (about 1,370 characters in total), each with pinyin, an English meaning and an example word.
Sources: the official grade lists at heritagechinese.com, plus the grade 2 and grade 3 unit 3 pages from the textbook.
Grades 1-3 entries were written by hand; grades 4-6 started from CC-CEDICT and were reviewed and corrected.
Level 2 also asks which meaning clue (radical, 意符) a character uses, from the textbook's Meaning Clues table.
Wrong pinyin choices never include another valid reading of the same character.
Data lives in `ZH_ML` and `ZH_RAD` in `src/banks.js`. The Adult level is chengyu (idioms).

## Portal games

Hidden mini games: after 10 rounds at a ★ level, a flickering portal can appear after a round (by chance, up to 4 a day) and asks whether to spend coins to jump in. They pay coins back for right answers. Games: Stone Hop, Lane Runner, Sky Gates, Tower Defense. Parents can try one from the parent area ("Try a portal game"). Rules and balance: `docs/arcade.md`.

## Settings

Music and sound-effect volume, voice speed, and English or Chinese interface.

## Stars and unlocks

A perfect 10/10 at a player's star level or higher (levels marked ★) earns a portal star;
3 stars (perfect rounds, not necessarily in a row) open a secret portal to the Anime Realm or the Game Realm (10 questions, 3 tries). Every perfect round unlocks a new buddy,
and five secret buddies unlock through special achievements. There is no money or allowance feature
in the web version (the payout code is still in `src/app.html` but switched off).

## Roadmap

**Phase 2: sign-in and sync**
- Parent account with Supabase Auth (Google, and email magic link through a real SMTP provider such as Resend).
- Kids are profiles under the parent account; children never need their own account or email.
- On first sign-in, merge the device's local progress into the account; then sync across devices.
- Postgres tables `players`, `rounds`, `payouts`, `settings` with row-level security (each family sees only its own rows).
- Supabase Free pauses after a week of inactivity; add a keep-alive or move to Pro once there are real users.

**Phase 2: voice**
- Pre-generate audio for fixed question text with a cloud TTS provider and serve it from the CDN.
- Keep the browser voice as a fallback for dynamic sentences. API keys stay server-side only.

**Before a public launch**
- Replace anime franchise names and characters in the bonus round with original content (trademark and copyright risk).
- Do not use "RCM" in marketing copy; describe levels as "graded music levels".
- Privacy policy: collect only the parent's email; no third-party ads, analytics or trackers (COPPA, PIPEDA).
  Serving users in mainland China needs a separate deployment with ICP filing and PIPL compliance.
