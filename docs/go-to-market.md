# Go-to-market plan (updated December 2026)

## Position
Bilingual (English and Chinese) practice app for kindergarten to grade 8: math, science, spelling, Chinese characters
(部编版 grade lists), French, Japanese, geography and RCM music theory, ear training and sight reading.
First audience: Chinese-Canadian families in the Greater Toronto Area; strongest wedge: RCM music students and their
teachers. Then North America. China: not before the family moves (mid-2027); it needs ICP filing, PIPL compliance,
minors' gaming rules and WeChat Pay (`docs/china.md`).

## Money
| Item | Now | Notes |
|---|---|---|
| Family membership | CAD 5.99 a month, CAD 49 a year | any number of children; no free trial (practice is already free) |
| What it adds | learning progress report, weekly email with mistakes and next steps, AI practice topics, subject requests | practice, games, cloud save and the 7-day report stay free |
| Founding families | CAD 29 first year, first 100 families | a Stripe promotion code, made on the day Stripe goes live |
| Invites | both families get one month (CAD 5.99 credit) when the invited family first pays | `docs/membership.md` "Invites" |
| Later: teacher plan | monthly, per teacher | assign AI topics to a class, see class progress; channel to 10–30 families per teacher |

Rough maths: free-to-paid usually converts 2–5%. 100 paying families ≈ CAD 4,900 a year (about 4,500 after Stripe);
that needs roughly 2,000–3,000 active families. Hosting and AI costs are small at this size.

## Channels, in order
| # | Channel | Why | Do |
|---|---|---|---|
| 1 | Families and teachers who already asked | fastest, free | 20–30 beta families with the founding code; ask each for an invite |
| 2 | RCM piano teachers | few tools practise theory, ear and sight reading; one teacher reaches many families | free for teachers; send `/learn/rcm-music-theory/?src=teacher` |
| 3 | Chinese weekend schools | bilingual is the point | teacher demo, flyer with a QR code (`?src=school`) |
| 4 | Xiaohongshu and WeChat parent groups | where GTA Chinese parents are | 2–3 screen recordings a week; the share card picture; tag links `?src=xhs` / `?src=wechat` |
| 5 | Search | free and lasting | subject pages under `/learn/` and `sitemap.xml` (`docs/landing.md`) |
| 6 | Reddit r/homeschool, Product Hunt | the wider North American market | after retention numbers look good |

Paid ads: not yet. Test with CAD 300–500 on one channel (Xiaohongshu) only when 4-week retention is at least 40% and
at least 3% of active families pay; keep going only if a paying family costs CAD 30 or less. Target parents, never children.

## Numbers to watch
- Activation: share of new families that finish 3 rounds on day one.
- Retention: share still playing weekly after 4 weeks (goal 40%).
- Conversion: share of active families that pay (goal 5%).
- Where families come from: `bb_sessions.src` (first link tag) and invites that turned into payments (`bb_referrals`).

## Done
Home page and subject request tickets; AI practice topics; Stripe checkout, portal, cancel, self-repair (test mode);
parent area tabs with the top-bar entry; learning progress; weekly email; invites with credits; share card; subject pages.

## Before charging (live)
- Stripe live: recreate product, prices (same lookup keys), portal and webhook; founding promotion code; live keys in Vercel.
- Review anime and game question banks for trademark risk; no character images.
- Stripe Tax; GST/HST small supplier threshold (CAD 30,000); COPPA if marketed in the US; legal review of the privacy notice.
- Support inbox: privacy@brainblast.online (Resend).
