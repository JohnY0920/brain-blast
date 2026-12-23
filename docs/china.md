# Using Brain Blast where Google or Supabase are slow or blocked (e.g. mainland China)

What the app does already (test: `tests/e2e_china.py`, which holds every request that leaves the site):

| Part | Behaviour |
|---|---|
| Fonts | Fredoka, Nunito and Noto Music are served from this site (`public/fonts`, OFL licences next to them), cached by the service worker. Chinese and Japanese use the device's own fonts (PingFang, Hiragino, Microsoft YaHei). No request to Google. |
| Game | All questions, the adventure, battles vs the computer, dungeons and portal games run on the device; progress is saved in localStorage. After the first visit the service worker serves the app offline. |
| Cloud calls | Cloud save, world boss and stats go through `netFetch` (`src/online.js`), which gives up after `NET_TIMEOUT` (10 s), so a blocked connection never leaves the app waiting. Online battles need Supabase Realtime and will not connect if it is blocked. |
| Analytics | Vercel Web Analytics loads from this site (`/_vercel/insights`). |

What is outside the code and has to be decided before a move:

| Item | Risk | Options |
|---|---|---|
| Hosting (Vercel, brainblast.online) | Vercel domains are reachable from China only some of the time, and slowly | Keep Vercel and accept it (the app works offline once loaded); or add a mirror on a host that serves China (needs an ICP filing for a mainland server; Hong Kong or Singapore hosting avoids the filing but can still be slow) |
| Supabase (cloud save, world boss, online battles) | Often slow or blocked | Play offline on each device (no sync); or move the small tables (`bb_progress`, `bb_world_hits`, `bb_sessions`) to a provider reachable from both countries |
| Speech voices | Device voices work offline; the optional TTS voices depend on their host | Device voices are the fallback already |

Check from China (or a VPN exit there) before relying on it: open brainblast.online, play a round, sign in to cloud save,
open the world boss.
