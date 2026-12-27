# Family membership (Stripe Billing)

One membership per family account (Supabase Auth user, the cloud save sign-in), any number of children.
Plans: monthly CAD 5.99 (`bb_family_monthly`) and yearly CAD 49 (`bb_family_yearly`), product
"Brain Blast Family Membership". There is no free trial: everyday practice is already free, so the first payment is at checkout.
(Subscriptions that started with a trial during testing still show as "Free trial" until it ends.) Members get AI practice topics, the Learning progress report and the weekly email (docs/parent.md), and subject requests (members only, `docs/requests.sql`);
everyday practice stays free.

Integration (Stripe implementation planner: hosted Checkout, flat-rate prices, customer portal, Smart
Retries, tax threshold monitoring):
- Parent area → "Family membership" (`memBoxHTML`, needs cloud save sign-in): plan buttons → `POST /api/checkout`
  `{plan, rid}` with the Supabase session token → `lib/members.js checkout()`: one Stripe customer per family
  (idempotency key `bb-cust-<uid>`, metadata `uid`), stored with `bb_member_set` before Checkout; price looked up by
  lookup key; Checkout Session in subscription mode with `subscription_data.metadata.uid`, `client_reference_id`,
  no trial, promotion codes allowed, idempotency key `bb-co-<uid>-<rid>`; the page goes to the
  returned checkout.stripe.com URL. Back on `/?member=success|cancel|cancelled|back` a short note shows.
- Parent area → **Membership** tab. Members see a status card (plan, price, Free trial / Active / Ending / Payment problem) and
  three actions: "Change plan or card" and "Invoices and receipts" → `POST /api/portal`; "Cancel membership" →
  `POST /api/portal {action:'cancel'}`, which first re-reads Stripe (`syncFromStripe`) and opens the portal straight at
  the cancel step for the live subscription that would still bill (`flow_data.subscription_cancel`, back to
  `/?member=cancelled`); if none is left to cancel, or Stripe refuses the cancel step, it opens the plain portal. When already cancelled the button is "Keep my membership"
  (plain portal, where it can be renewed). Non-members with an old customer get "Past invoices and receipts".
- Every time the parent area loads membership on a new page load and the family has a Stripe customer, the page calls
  `POST /api/portal {action:'sync'}` once: the server lists the customer's subscriptions (`syncFromStripe`) and stores the
  one that counts (`bestSub`: a live one that keeps billing, else a live one that is ending, else the newest). So a cancel
  or plan change shows right away even if a webhook was missed, and a duplicate that would still charge is never hidden.
- The portal (configuration `bpc_…` is the account default:
  cancel at period end with a reason, update card, invoices, switch monthly/yearly with proration, update email).
- `POST /api/stripe-webhook`: verifies `Stripe-Signature` (HMAC-SHA256, 5-minute tolerance) on the raw body, then for
  checkout.session.completed, customer.subscription.created/updated/deleted/paused/resumed, invoice.paid and
  invoice.payment_failed re-reads the subscription from Stripe and stores its current state with `bb_member_set`
  (so duplicate or out-of-order events cannot leave stale state). A failed save returns an error so Stripe retries.
- Supabase (`docs/membership.sql`): table `bb_members` (status, plan, period end, cancel flag, trial end; parents read
  their own row via `bb_my_membership()`), `bb_private` with `member_sync_secret`, and `bb_member_set(p_secret, …)`
  which only the webhook and checkout can call (shared secret, no service key).
- Who is a member: status `active`, `trialing` or `past_due` (Stripe retries the card meanwhile). `lib/gen.js` also
  accepts accounts listed in `AI_ALLOW_EMAILS` (complimentary access).

## Setup
1. Run `docs/membership.sql` in Supabase; copy the `member_sync_secret` it prints.
2. Vercel env: `STRIPE_SECRET_KEY` (sk_test_… while testing), `MEMBER_SYNC_SECRET` (from step 1),
   `STRIPE_WEBHOOK_SECRET` (step 3).
3. Stripe Dashboard → Developers → Webhooks → Add endpoint `https://brainblast.online/api/stripe-webhook`, events:
   checkout.session.completed, customer.subscription.created, customer.subscription.updated,
   customer.subscription.deleted, customer.subscription.paused, customer.subscription.resumed, invoice.paid,
   invoice.payment_failed. Copy its signing secret (whsec_…) into `STRIPE_WEBHOOK_SECRET`, then redeploy.
4. Stripe Dashboard → Billing → Revenue recovery: keep Smart Retries and failed-payment emails on.
5. Live (done 2026-12-27, account PlayProjection Inc.): product `prod_VtAjzAzBTzqnFl`, prices
   `price_1UrONtGvEuwgdjp4ssNJc3bh` (CAD 5.99/month, `bb_family_monthly`) and `price_1UrONuGvEuwgdjp4KAacXFLZ`
   (CAD 49/year, `bb_family_yearly`), default portal configuration `bpc_1UrOO2GvEuwgdjp4ZLEVOIte` (switch plan, card,
   invoices, cancel at period end), webhook `we_1UrKGEGvEuwgdjp4FbU2T9zT`, live keys in Vercel.
   Founding code `FOUNDING`: coupon `ZGLOZrmA`, CA$20 off once (CA$29 first year), yearly plan only (minimum
   CA$49), first payment only, 100 uses. Families type it on the Stripe checkout page.

A stored Stripe customer that this Stripe account does not know (test-mode ids after going live, or a deleted
customer) is cleared by `syncFromStripe` (`bb_member_set` with status `gone`); checkout then makes a fresh customer.
With a customer on file, checkout asks Stripe before refusing as "already a member".

Tests: `node tests/check_members.mjs` (in CI: checkout, portal, signature, webhook ordering/duplicates, save failure,
membership gating of AI topics) and `tests/e2e_membership.py` (parent-area UI with faked Supabase and /api).

## Invites (`docs/referrals.sql`)

- Every signed-in family has one invite code (`bb_my_ref_code`, 7 characters from A-Z and 2-9). Membership tab →
  "Invite a family" (`inviteHTML`): the link `https://brainblast.online/?ref=CODE`, Copy, Share (Web Share where the
  browser has it) and how many invited families have joined.
- A link with `?ref=CODE` (app or `/home/`) keeps the code in `localStorage.bb_ref` (this device, not synced) and marks
  the first-touch source `bb_src = 'ref'` (`?src=<tag>` sets any other tag). Not-yet-members who came through a code see a
  note in the Membership tab.
- Checkout sends `ref`; the server puts it on the subscription (`subscription_data.metadata.ref`) only for a family's
  first subscription (no stored subscription and none in Stripe).
- Reward: on `invoice.paid` with `billing_reason = subscription_create` and `amount_paid > 0`, the webhook calls
  `bb_ref_record` (first code wins; own code ignored) and gives a CA$5.99 credit (`REF_CREDIT`, customer balance
  transaction, idempotency key `bb-ref-<invited uid>-referred|referrer`) to the invited family and to the inviting
  family's Stripe customer, marking each side with `bb_ref_mark`. If the inviting family has no Stripe customer yet,
  its month waits (`bb_ref_pending`) and is credited at its own first checkout.
- The credit is used by Stripe on the family's next invoice. The Stripe key needs Customers write (balance transactions).
- Tests: `node tests/check_members.mjs` (code on checkout, first payment credits both once, renewals and own code don't,
  pending inviter), `tests/e2e_membership.py` (code and source kept from the link, invite block, copy, `ref` on checkout).
