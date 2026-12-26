# Landing page

New visitors (no players on this device) on brainblast.online or a *.vercel.app preview see a landing page before
the game (`#landing` in `src/app.html`, `LAND_ON`, `showLanding`). Local copies and CI skip it unless the URL has
`?bblanding`, the same way `WB_LIVE` keeps tests off the shared world boss. `?bbtest` never shows it.

- Sections: hero (headline, subjects line, Start free, See what's inside, Sign in link, three phone screenshots),
  14 subjects, why kids keep coming back, for parents, free during the beta (Start free, Share with a friend,
  note for piano and Chinese school teachers), footer (privacy notice, contact).
- Both languages via `data-zh`; the EN / 中文 switch saves `mq_lang`. A first visit from a Chinese browser
  (`navigator.language` starts with zh) with no saved language shows Chinese.
- Start free closes the page and opens Add a player. Sign in opens Settings at the cloud save box, for families
  setting up a new device. A family with players never sees the page.
- Share uses the Web Share sheet, or copies https://brainblast.online/ where that is missing.
- Images: `public/landing/battle.webp`, `kart.webp`, `map.webp` (780x1520) and the link preview
  `public/landing/og.jpg` (1200x630), with Open Graph and Twitter tags in the page head.
- Test: `tests/e2e_landing.py`.

When the subjects, modes or parent tools change, keep the page true (and the privacy notice).
