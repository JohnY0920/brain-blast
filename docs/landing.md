# Landing page

New visitors (no players on this device) on brainblast.online or a *.vercel.app preview see a landing page before
the game (`#landing` in `src/app.html`, `LAND_ON`, `showLanding`). Local copies and CI skip it unless the URL has
`?bblanding`, the same way `WB_LIVE` keeps tests off the shared world boss. `?bbtest` never shows it.

- Look: parent-facing and calm. Figtree (self-hosted, `public/fonts/figtree-*`, OFL), ink navy `#14213d` on white,
  sky blue `#1f7ae0` for actions, sunshine `#ffcf3a` only for small markers. The one lively element is the hero
  question card (`LX_Q`, `lxDemoShow`/`lxDemoPick`): four real question types (math, Chinese, French, music theory)
  a visitor can answer; it moves to the next one after an answer.
- Sections: sticky top bar (Subjects, For parents, FAQ, EN/中文, Start free), hero (headline, lede, Start free,
  Sign in to cloud save, question card), three phone screenshots with captions, the 14 subjects as a two-column
  list, getting started in three steps, what parents control (navy band), FAQ (details/summary), closing call to
  action with Share the link, footer.
- English first for everyone; the EN / 中文 switch saves `mq_lang` (a saved choice is kept on the next visit).
- Start free closes the page and opens Add a player. Sign in opens Settings at the cloud save box, for families
  setting up a new device. A family with players never sees the page.
- Share uses the Web Share sheet, or copies https://brainblast.online/ where that is missing.
- Images: `public/landing/battle.webp`, `kart.webp`, `map.webp` (780x1520) and the link preview
  `public/landing/og.jpg` (1200x630), with Open Graph and Twitter tags in the page head.
- Test: `tests/e2e_landing.py`.

When the subjects, modes or parent tools change, keep the page true (and the privacy notice).
