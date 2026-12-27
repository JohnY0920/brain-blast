// Family membership with Stripe Billing (hosted Checkout + customer portal + webhooks). Spec: docs/membership.md.
// Pure logic with injected fetch and env so tests/check_members.mjs can run it without the network.
// Membership rows live in Supabase table bb_members (docs/membership.sql). The webhook writes them through the
// security-definer function bb_member_set, which checks MEMBER_SYNC_SECRET, so no Supabase service key is needed.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { SB_URL, SB_KEY } from './gen.js';

export class PayError extends Error {
  constructor(status, code, detail) { super(code); this.status = status; this.code = code; this.detail = detail; }
}
export const SITE = 'https://brainblast.online';
export const PLANS = { monthly: 'bb_family_monthly', yearly: 'bb_family_yearly' }; // Stripe price lookup keys
const MEMBER_STATES = new Set(['active', 'trialing', 'past_due']);
export const isMember = (row) => !!row && MEMBER_STATES.has(row.status);

/** Form-encodes nested params the way the Stripe API expects (a[b][0]=c). */
export function formEncode(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => (x && typeof x === 'object' ? formEncode(x, `${key}[${i}]`, out) : out.push(`${encodeURIComponent(`${key}[${i}]`)}=${encodeURIComponent(x)}`)));
    else if (typeof v === 'object') formEncode(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
  }
  return out.join('&');
}

export async function stripe(fetchFn, key, method, path, params, idem) {
  const get = method === 'GET';
  const q = params ? formEncode(params) : '';
  const r = await fetchFn(`https://api.stripe.com${path}${get && q ? `?${q}` : ''}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', ...(idem ? { 'Idempotency-Key': idem } : {}) },
    body: get ? undefined : q,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new PayError(502, 'stripe_failed', `${r.status} ${j?.error?.code || ''} ${j?.error?.message || ''}`.trim());
  return j;
}

async function sbRpc(fetchFn, fn, args, token) {
  return fetchFn(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token || SB_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {}),
  });
}

/** The signed-in parent (Supabase session token) and their membership row. */
export async function whoAndRow(fetchFn, token) {
  if (!token) throw new PayError(401, 'sign_in');
  const ur = await fetchFn(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
  if (!ur.ok) throw new PayError(401, 'sign_in');
  const user = await ur.json();
  if (!user?.id || !user?.email) throw new PayError(401, 'sign_in');
  const mr = await sbRpc(fetchFn, 'bb_my_membership', {}, token);
  if (!mr.ok) throw new PayError(503, 'not_set_up');
  const rows = await mr.json();
  const row = Array.isArray(rows) ? rows[0] || null : rows || null;
  return { user, row };
}

/** Stores what Stripe says about a family's subscription (or just its customer id before checkout). */
export async function saveMember(fetchFn, env, uid, f) {
  const r = await sbRpc(fetchFn, 'bb_member_set', {
    p_secret: env.MEMBER_SYNC_SECRET, p_uid: uid, p_customer: f.customer || null, p_subscription: f.subscription || null,
    p_status: f.status || 'none', p_price: f.price || null, p_interval: f.interval || null,
    p_period_end: f.period_end || null, p_cancel: !!f.cancel, p_trial_end: f.trial_end || null,
  });
  if (!r.ok) throw new PayError(503, 'save_failed', `bb_member_set ${r.status}`);
}

// ---- invites (docs/referrals.sql): one month of credit for both families when an invited family first pays ----
export const REF_CREDIT = 599; // cents CAD, one month of the monthly plan
export const refCode = (v) => { const c = String(v || '').trim().toUpperCase(); return /^[A-Z2-9]{6,10}$/.test(c) ? c : null; };
async function sbCall(fetchFn, fn, args) {
  const r = await sbRpc(fetchFn, fn, args);
  if (!r.ok) throw new PayError(503, 'save_failed', `${fn} ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}
async function giveCredit(fetchFn, key, customer, idem, why) {
  await stripe(fetchFn, key, 'POST', `/v1/customers/${encodeURIComponent(customer)}/balance_transactions`,
    { amount: -REF_CREDIT, currency: 'cad', description: why }, idem);
}
/** After a referred family's first payment: record the pair and credit whoever is still owed (idempotent). */
export async function rewardInvite(fetchFn, env, { code, referred, referredCustomer }) {
  const rows = await sbCall(fetchFn, 'bb_ref_record', { p_secret: env.MEMBER_SYNC_SECRET, p_code: code, p_referred: referred });
  const r = rows?.[0];
  if (!r) return { invite: 'none' };
  const out = {};
  if (!r.referred_credited && referredCustomer) {
    await giveCredit(fetchFn, env.STRIPE_SECRET_KEY, referredCustomer, `bb-ref-${referred}-referred`, 'Brain Blast invite: one month credit');
    await sbCall(fetchFn, 'bb_ref_mark', { p_secret: env.MEMBER_SYNC_SECRET, p_referred: referred, p_who: 'referred' });
    out.referred = 'credited';
  }
  if (!r.referrer_credited && r.referrer_customer) {
    await giveCredit(fetchFn, env.STRIPE_SECRET_KEY, r.referrer_customer, `bb-ref-${referred}-referrer`, 'Brain Blast: thanks for inviting a family (one month credit)');
    await sbCall(fetchFn, 'bb_ref_mark', { p_secret: env.MEMBER_SYNC_SECRET, p_referred: referred, p_who: 'referrer' });
    out.referrer = 'credited';
  } else if (!r.referrer_credited) out.referrer = 'pending';
  return out;
}
/** At a family's checkout: credit months owed to it for families it invited before it had a Stripe customer. */
async function takePending(fetchFn, env, uid, customer) {
  const rows = (await sbCall(fetchFn, 'bb_ref_pending', { p_secret: env.MEMBER_SYNC_SECRET, p_uid: uid })) || [];
  for (const { referred } of rows) {
    await giveCredit(fetchFn, env.STRIPE_SECRET_KEY, customer, `bb-ref-${referred}-referrer`, 'Brain Blast: thanks for inviting a family (one month credit)');
    await sbCall(fetchFn, 'bb_ref_mark', { p_secret: env.MEMBER_SYNC_SECRET, p_referred: referred, p_who: 'referrer' });
  }
  return rows.length;
}

/** What we store about one Stripe subscription. */
export function subFields(sub) {
  const item = sub.items?.data?.[0] || {};
  const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
  return {
    customer, subscription: sub.id, status: sub.status, price: item.price?.id,
    interval: item.price?.recurring?.interval, period_end: item.current_period_end || sub.current_period_end || null,
    cancel: !!sub.cancel_at_period_end || !!sub.cancel_at, trial_end: sub.trial_end || null,
  };
}
/** The subscription that decides membership: a live one (active/trialing/past_due) that will keep billing first,
 *  then a live one that is ending, then the newest of the rest. Showing a billing one first means a duplicate that
 *  would still charge is never hidden behind one that was cancelled. */
export function bestSub(list) {
  const subs = (list || []).filter(Boolean);
  const live = subs.filter((x) => MEMBER_STATES.has(x.status));
  const billing = live.filter((x) => !x.cancel_at_period_end && !x.cancel_at);
  const pool = billing.length ? billing : live.length ? live : subs;
  return pool.sort((a, b) => (b.created || 0) - (a.created || 0))[0] || null;
}
/** Reads the family's subscriptions straight from Stripe and stores the one that counts.
 *  Self-heals when a webhook was missed. Returns { fields, count } (fields null when there are none). */
export const noSuchCustomer = (e) => e instanceof PayError && /resource_missing|No such customer/i.test(e.detail || e.message || '');
export async function syncFromStripe(fetchFn, env, uid, customer) {
  let list;
  try { list = await stripe(fetchFn, env.STRIPE_SECRET_KEY, 'GET', '/v1/subscriptions', { customer, status: 'all', limit: 20 }); }
  catch (e) {
    // the stored customer is not in this Stripe account (a test-mode customer after going live, or deleted):
    // the family has no subscription here, and checkout makes a fresh customer
    if (!noSuchCustomer(e)) throw e;
    await saveMember(fetchFn, env, uid, { status: 'gone' });
    return { fields: null, count: 0, gone: true };
  }
  const subs = list?.data || [];
  const best = bestSub(subs);
  if (!best) return { fields: null, count: 0 };
  const fields = subFields(best);
  await saveMember(fetchFn, env, uid, fields);
  return { fields, count: subs.length };
}

function needKeys(env, ...names) { for (const n of names) if (!env[n]) throw new PayError(503, 'not_configured', n); }

/** POST /api/checkout {plan, rid}: a hosted Checkout Session in subscription mode for the signed-in family. */
export async function checkout({ body, token, env, fetchFn = fetch }) {
  needKeys(env, 'STRIPE_SECRET_KEY', 'MEMBER_SYNC_SECRET');
  const plan = body?.plan === 'yearly' ? 'yearly' : body?.plan === 'monthly' ? 'monthly' : null;
  if (!plan) throw new PayError(400, 'bad_plan');
  const rid = /^[a-z0-9]{8,40}$/i.test(String(body?.rid || '')) ? String(body.rid) : null;
  if (!rid) throw new PayError(400, 'bad_request');
  const { user, row } = await whoAndRow(fetchFn, token);
  // with a Stripe customer on file, Stripe decides (the stored row can be stale); without one, the row does
  if (!row?.customer && isMember(row)) throw new PayError(409, 'already_member');
  const key = env.STRIPE_SECRET_KEY;
  // ask Stripe too, so a missed webhook can never lead to a second subscription
  let pastSubs = 0, gone = false;
  if (row?.customer) {
    const r = await syncFromStripe(fetchFn, env, user.id, row.customer);
    if (r.fields && isMember(r.fields)) throw new PayError(409, 'already_member');
    pastSubs = r.count; gone = !!r.gone;
  }
  // one Stripe customer per family account, created once and stored before anything else
  let customer = gone ? null : row?.customer || null;
  if (!customer) {
    const c = await stripe(fetchFn, key, 'POST', '/v1/customers', { email: user.email, metadata: { uid: user.id, app: 'brain-blast' } }, `bb-cust-${user.id}`);
    customer = c.id;
    await saveMember(fetchFn, env, user.id, { customer, status: row?.status || 'none' });
  }
  // months owed for families this family invited earlier (best effort: never blocks checkout)
  try { await takePending(fetchFn, env, user.id, customer); } catch (e) { console.error('invite pending', e.code || e.message); }
  // an invite code counts only for a family's first subscription
  const ref = (gone || !row?.subscription) && !pastSubs ? refCode(body?.ref) : null;
  const prices = await stripe(fetchFn, key, 'GET', '/v1/prices', { lookup_keys: [PLANS[plan]], active: 'true' });
  const price = prices?.data?.[0]?.id;
  if (!price) throw new PayError(503, 'not_configured', 'price ' + PLANS[plan]);
  const s = await stripe(fetchFn, key, 'POST', '/v1/checkout/sessions', {
    mode: 'subscription', ui_mode: 'hosted_page', customer, client_reference_id: user.id,
    line_items: [{ price, quantity: 1 }],
    subscription_data: { metadata: { uid: user.id, ...(ref ? { ref } : {}) } }, // no free trial: everyday practice is already free
    allow_promotion_codes: 'true',
    success_url: `${SITE}/?member=success`, cancel_url: `${SITE}/?member=cancel`,
    metadata: { uid: user.id, plan },
  }, `bb-co-${user.id}-${rid}`);
  if (!s?.url) throw new PayError(502, 'stripe_failed', 'no url');
  return { url: s.url };
}

/** POST /api/portal: the Stripe customer portal for the signed-in family. */
export async function portal({ token, env, action = '', fetchFn = fetch }) {
  needKeys(env, 'STRIPE_SECRET_KEY');
  const { user, row } = await whoAndRow(fetchFn, token);
  if (!row?.customer) throw new PayError(404, 'no_customer');
  if (action === 'sync') {
    needKeys(env, 'MEMBER_SYNC_SECRET');
    const { fields } = await syncFromStripe(fetchFn, env, user.id, row.customer);
    return { status: fields?.status || 'none' };
  }
  if (env.MEMBER_SYNC_SECRET && action !== 'cancel') {
    const r = await syncFromStripe(fetchFn, env, user.id, row.customer);
    if (r.gone) throw new PayError(404, 'no_customer');
  }
  const params = { customer: row.customer, return_url: `${SITE}/?member=back` };
  // "Cancel membership" goes straight to Stripe's cancel step. Which subscription is decided from Stripe right now,
  // not from our stored row (which can lag behind a missed webhook): the live one that would still bill.
  if (action === 'cancel') {
    let target = null;
    if (env.MEMBER_SYNC_SECRET) {
      const { fields, gone } = await syncFromStripe(fetchFn, env, user.id, row.customer);
      if (gone) throw new PayError(404, 'no_customer');
      if (fields && isMember(fields) && !fields.cancel) target = fields.subscription;
    } else if (row.subscription && isMember(row) && !row.cancel_at_period_end) target = row.subscription;
    if (target) params.flow_data = { type: 'subscription_cancel', subscription_cancel: { subscription: target },
      after_completion: { type: 'redirect', redirect: { return_url: `${SITE}/?member=cancelled` } } };
  }
  let s;
  try { s = await stripe(fetchFn, env.STRIPE_SECRET_KEY, 'POST', '/v1/billing_portal/sessions', params); }
  catch (e) {
    if (!params.flow_data) throw e;
    delete params.flow_data; // Stripe refused the cancel step (e.g. already cancelling): open the plain portal instead
    s = await stripe(fetchFn, env.STRIPE_SECRET_KEY, 'POST', '/v1/billing_portal/sessions', params);
  }
  return { url: s.url };
}

/** Checks the Stripe-Signature header (v1 HMAC-SHA256 of "t.payload") within 5 minutes. */
export function verifySignature(raw, header, secret, now = Date.now()) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(String(header).split(',').map((p) => p.split('=')).filter((p) => p.length === 2).map(([k, v]) => [k.trim(), v.trim()]));
  const t = Number(parts.t);
  const sigs = String(header).split(',').filter((p) => p.trim().startsWith('v1=')).map((p) => p.trim().slice(3));
  if (!t || !sigs.length || Math.abs(now / 1000 - t) > 300) return false;
  const want = createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  return sigs.some((s) => s.length === want.length && timingSafeEqual(Buffer.from(s), Buffer.from(want)));
}

const SUB_EVENTS = new Set(['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated',
  'customer.subscription.deleted', 'customer.subscription.paused', 'customer.subscription.resumed', 'invoice.paid', 'invoice.payment_failed']);

/** Which subscription an event is about. */
export function subOf(evt) {
  const o = evt?.data?.object || {};
  if (evt.type.startsWith('customer.subscription.')) return o.id;
  if (evt.type === 'checkout.session.completed') return o.mode === 'subscription' ? o.subscription : null;
  if (evt.type.startsWith('invoice.')) return o.subscription || o.parent?.subscription_details?.subscription || null;
  return null;
}

/** POST /api/stripe-webhook: re-reads the subscription from Stripe and stores its current state. */
export async function webhook({ raw, sig, env, fetchFn = fetch, now }) {
  needKeys(env, 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'MEMBER_SYNC_SECRET');
  if (!verifySignature(raw, sig, env.STRIPE_WEBHOOK_SECRET, now)) throw new PayError(400, 'bad_signature');
  let evt; try { evt = JSON.parse(raw); } catch { throw new PayError(400, 'bad_json'); }
  if (!SUB_EVENTS.has(evt.type)) return { ignored: evt.type };
  const id = subOf(evt);
  if (!id) return { ignored: 'no subscription' };
  const key = env.STRIPE_SECRET_KEY;
  const sub = await stripe(fetchFn, key, 'GET', `/v1/subscriptions/${encodeURIComponent(id)}`);
  const f = subFields(sub), customer = f.customer;
  let uid = sub.metadata?.uid || (evt.type === 'checkout.session.completed' ? evt.data.object.client_reference_id : null);
  if (!uid && customer) uid = (await stripe(fetchFn, key, 'GET', `/v1/customers/${encodeURIComponent(customer)}`)).metadata?.uid;
  if (!uid || !/^[0-9a-f-]{36}$/i.test(uid)) return { ignored: 'no family' };
  await saveMember(fetchFn, env, uid, f);
  // invites: the first paid invoice of a subscription that came through an invite code
  const inv = evt.data.object || {};
  const ref = refCode(sub.metadata?.ref);
  if (ref && evt.type === 'invoice.paid' && inv.billing_reason === 'subscription_create' && inv.amount_paid > 0) {
    const invite = await rewardInvite(fetchFn, env, { code: ref, referred: uid, referredCustomer: customer });
    return { saved: sub.status, invite };
  }
  return { saved: sub.status };
}
