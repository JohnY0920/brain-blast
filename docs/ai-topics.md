# AI practice topics (membership)

A parent turns a topic, or a pasted word list or short reading, into a multiple-choice practice set with Claude.
Saved sets appear for every child under "My topics" on the home screen and play as normal 10-question rounds.

## Flow
1. Parent area (behind the PIN) → "AI practice topics": topic, optional material (up to 4000 characters), level
   (kindergarten to grade 8, adult), language (English and Chinese / English practice / Chinese practice), 10/15/20
   questions. "Make questions" posts to `/api/gen` with the parent's Supabase session token (`window.bbAuthToken`
   in `src/sync.js`), so the parent must be signed in to cloud save.
2. `api/gen.js` → `lib/gen.js` `generate()`:
   - checks the token with Supabase `/auth/v1/user`;
   - members only: a family membership in `active`, `trialing` or `past_due` (docs/membership.md), or an account
     email listed in `AI_ALLOW_EMAILS` (comma separated, complimentary access);
   - budget: `bb_ai_month_total()` (all families, this UTC month) against `AI_MONTHLY_USD` (default 15) and
     `bb_ai_my_today()` against `AI_DAILY_PER_FAMILY` (default 10); refuses if these cannot be checked;
   - calls Claude (`AI_MODEL`, default `claude-sonnet-5-5`, Sonnet 5.5 at USD 2 / 10 per million input / output
     tokens) with a forced `save_questions` tool, kid-safe instructions, and the material wrapped as content;
   - records the cost in `bb_ai_usage` with the parent's own session (RLS), then drops malformed questions
     (`cleanQuestions`: four different answers, lengths capped). Fewer than 5 usable is an error.
3. Preview in the parent area: each question with its answer and wrong answers; remove any; save (at least 5).
4. Stored in `mq_custom` (synced, merged per set by newest `ts`; deleting leaves `{id, del, ts}`), shape
   `{id: {id, title:{en,zh}, grade, lang, qs:[{q,a,w:[3],why}], best:{kidId:score}, created, ts}}`.
5. Playing: `startCustom(id)` → `start('custom')` (the same path as the bonus realms, `S.sid = 'custom'`): questions
   come from the set in random order (`cusQ`), Chinese or English text by the set's language and the UI language,
   coins = score with ledger source `custom`, best score per child, no wrong-answer review, no portal.

## Setup (once)
- Run `docs/ai.sql` in the Supabase SQL editor.
- Vercel environment variables: `ANTHROPIC_API_KEY`, `AI_ALLOW_EMAILS`, optional `AI_MONTHLY_USD`,
  `AI_DAILY_PER_FAMILY`, `AI_MODEL`. Never put the key in the repo or the page.

## Errors shown to parents
sign_in, not_member, month_budget, day_limit, need_topic, refused, not_configured, not_set_up, ai_failed, net
(`AI_ERR` in `src/app.html`).

Tests: `node tests/check_gen.mjs` (server logic with fake Supabase and Claude, in CI) and `tests/e2e_aitopics.py`.
