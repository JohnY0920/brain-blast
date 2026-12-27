// Checks lib/members.js (Stripe membership) against fake Supabase and Stripe. No network.
import { createHmac } from 'node:crypto';
import { checkout, portal, webhook, verifySignature, formEncode, subOf, PayError } from '../lib/members.js';
import { generate } from '../lib/gen.js';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const json = (v, status = 200) => ({ ok: status < 400, status, json: async () => v });
const UID = '11111111-2222-3333-4444-555555555555';
const env = { STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_test', MEMBER_SYNC_SECRET: 'sync', ANTHROPIC_API_KEY: 'k' };
function world(o = {}) {
  const db = { row: o.row === undefined ? null : o.row, saves: [], stripe: [], sub: o.sub || null, refs: o.refs || { codes: {}, pairs: {}, customers: {} }, rpcs: [] };
  const f = async (url, init = {}) => {
    const body = init.body;
    if (url.endsWith('/auth/v1/user')) return o.noUser ? json({}, 401) : json({ id: UID, email: 'mom@example.com' });
    if (url.endsWith('/rpc/bb_my_membership')) return o.noSql ? json({}, 404) : json(db.row ? [db.row] : []);
    if (url.endsWith('/rpc/bb_member_set')) {
      const a = JSON.parse(body);
      if (a.p_secret !== 'sync') return json({ message: 'not allowed' }, 400);
      if (o.saveFails) return json({}, 500);
      db.saves.push(a);
      if (a.p_status === 'gone') { db.row = { uid: a.p_uid, customer: null, subscription: null, status: 'none' }; return json(null, 204); }
      db.row = { uid: a.p_uid, customer: a.p_customer || db.row?.customer, subscription: a.p_subscription || db.row?.subscription, status: a.p_subscription || !db.row?.subscription ? a.p_status : db.row.status };
      return json(null, 204);
    }
    if (url.includes('/rpc/bb_ref_')) {
      const a = JSON.parse(body); db.rpcs.push({ fn: url.split('/rpc/')[1], ...a });
      if (a.p_secret !== 'sync') return json({ message: 'not allowed' }, 400);
      const R = db.refs; // { codes: {CODE: uid}, pairs: {referred: {referrer, rd, rr}}, customers: {uid: cus} }
      if (url.endsWith('bb_ref_record')) {
        const ref = R.codes?.[a.p_code];
        if (ref && ref !== a.p_referred && !R.pairs[a.p_referred]) R.pairs[a.p_referred] = { referrer: ref, rd: false, rr: false };
        const p = R.pairs[a.p_referred];
        return json(p ? [{ referrer: p.referrer, referrer_customer: R.customers?.[p.referrer] || null, referred_credited: p.rd, referrer_credited: p.rr }] : []);
      }
      if (url.endsWith('bb_ref_mark')) { const p = R.pairs[a.p_referred]; if (a.p_who === 'referred') p.rd = true; else p.rr = true; return json(null, 204); }
      if (url.endsWith('bb_ref_pending')) return json(Object.entries(R.pairs).filter(([, p]) => p.referrer === a.p_uid && p.rd && !p.rr).map(([k]) => ({ referred: k })));
    }
    if (url.includes('api.stripe.com')) {
      db.stripe.push({ url, method: init.method, body, idem: init.headers['Idempotency-Key'] });
      if (url.endsWith('/v1/customers') && init.method === 'POST') return json({ id: 'cus_1' });
      if (url.includes('/v1/prices')) return json({ data: url.includes('bb_family_yearly') ? [{ id: 'price_y' }] : [{ id: 'price_m' }] });
      if (url.endsWith('/v1/checkout/sessions')) return json({ id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/cs_1' });
      if (url.endsWith('/v1/billing_portal/sessions')) return o.refuseFlow && String(body).includes('flow_data') ? json({ error: { code: 'invalid', message: 'already set to be canceled' } }, 400) : json({ url: 'https://billing.stripe.com/p/session/x' });
      if (url.includes('/v1/subscriptions?')) return o.gone ? json({ error: { code: 'resource_missing', message: 'No such customer: cus_test' } }, 400) : json({ data: o.list || [] });
      if (url.includes('/v1/subscriptions/')) return json(db.sub);
      if (url.includes('/balance_transactions')) return json({ id: 'cbtxn_1' });
      if (url.includes('/v1/customers/')) return json({ id: 'cus_1', metadata: { uid: UID } });
    }
    return json({}, 404);
  };
  return { f, db };
}
async function code(p) { try { await p; return 'none'; } catch (e) { return e instanceof PayError ? e.code : 'crash:' + e.message; } }

ok(formEncode({ a: 1, b: { c: 'x y' }, d: [{ e: 2 }], k: ['p'] }) === 'a=1&b%5Bc%5D=x%20y&d%5B0%5D%5Be%5D=2&k%5B0%5D=p', 'form encoding of nested params');
// checkout
ok(await code(checkout({ body: { plan: 'monthly', rid: 'abcdefgh1' }, token: 't', env: {}, fetchFn: world().f })) === 'not_configured', 'no keys: not configured');
ok(await code(checkout({ body: { plan: 'weekly', rid: 'abcdefgh1' }, token: 't', env, fetchFn: world().f })) === 'bad_plan', 'unknown plan');
ok(await code(checkout({ body: { plan: 'monthly', rid: 'abcdefgh1' }, token: '', env, fetchFn: world().f })) === 'sign_in', 'signed out');
ok(await code(checkout({ body: { plan: 'monthly', rid: 'abcdefgh1' }, token: 't', env, fetchFn: world({ noSql: true }).f })) === 'not_set_up', 'membership SQL missing');
ok(await code(checkout({ body: { plan: 'monthly', rid: 'abcdefgh1' }, token: 't', env, fetchFn: world({ row: { status: 'active', customer: 'cus_1', subscription: 'sub_1' }, list: [{ id: 'sub_1', status: 'active', created: 5, items: { data: [{ price: { id: 'price_m', recurring: { interval: 'month' } } }] } }] }).f })) === 'already_member', 'already a member (checked with Stripe)');
ok(await code(checkout({ body: { plan: 'monthly', rid: 'abcdefgh1' }, token: 't', env, fetchFn: world({ row: { status: 'active', subscription: 'sub_1' } }).f })) === 'already_member', 'already a member (no customer on file)');
{ // a test-mode customer left over after going live: Stripe says it does not exist, so start fresh
  const w = world({ gone: true, row: { status: 'trialing', customer: 'cus_test', subscription: 'sub_test' } });
  const r = await checkout({ body: { plan: 'monthly', rid: 'abcdefgh1', ref: 'AB3CDEFG' }, token: 't', env, fetchFn: w.f });
  ok(r.url && w.db.saves.some((x) => x.p_status === 'gone'), 'missing customer: row cleared, checkout continues');
  ok(w.db.stripe.some((x) => x.url.endsWith('/v1/customers') && x.method === 'POST') && w.db.row.customer === 'cus_1', 'missing customer: a new Live customer is made');
  ok(w.db.stripe.some((x) => x.url.endsWith('/v1/checkout/sessions') && String(x.body).includes('AB3CDEFG')), 'missing customer: invite code still counts');
  const w2 = world({ gone: true, row: { status: 'trialing', customer: 'cus_test', subscription: 'sub_test' } });
  ok(await code(portal({ token: 't', env, action: 'cancel', fetchFn: w2.f })) === 'no_customer' && w2.db.row.status === 'none', 'missing customer: cancel says no membership');
  const w3 = world({ gone: true, row: { status: 'trialing', customer: 'cus_test', subscription: 'sub_test' } });
  const s3 = await portal({ token: 't', env, action: 'sync', fetchFn: w3.f });
  ok(s3.status === 'none', 'missing customer: sync reports none');
}
{
  const w = world();
  const out = await checkout({ body: { plan: 'yearly', rid: 'abcdefgh1' }, token: 't', env, fetchFn: w.f });
  ok(out.url.startsWith('https://checkout.stripe.com/'), 'returns the hosted Checkout URL');
  const cust = w.db.stripe.find((c) => c.url.endsWith('/v1/customers'));
  ok(cust && cust.idem === `bb-cust-${UID}` && cust.body.includes('metadata%5Buid%5D=' + UID), 'customer created once per family with the family id');
  ok(w.db.saves[0]?.p_customer === 'cus_1' && w.db.saves[0].p_status === 'none', 'customer id stored before checkout');
  const cs = w.db.stripe.find((c) => c.url.endsWith('/v1/checkout/sessions'));
  const p = new URLSearchParams(cs.body);
  ok(p.get('mode') === 'subscription' && p.get('customer') === 'cus_1' && p.get('line_items[0][price]') === 'price_y', 'subscription session for the yearly price');
  ok(!p.has('subscription_data[trial_period_days]') && p.get('subscription_data[metadata][uid]') === UID && p.get('client_reference_id') === UID, 'no free trial; family id on the subscription');
  ok(cs.idem === `bb-co-${UID}-abcdefgh1`, 'idempotency key from the family and request id');
}
{
  const w = world({ row: { status: 'canceled', customer: 'cus_1', subscription: 'sub_old' } });
  await checkout({ body: { plan: 'monthly', rid: 'abcdefgh2' }, token: 't', env, fetchFn: w.f });
  const p = new URLSearchParams(w.db.stripe.find((c) => c.url.endsWith('/v1/checkout/sessions')).body);
  ok(!w.db.stripe.some((c) => c.url.endsWith('/v1/customers')) && !p.has('subscription_data[trial_period_days]'), 'returning family: same customer, no trial');
}
// portal
ok(await code(portal({ token: 't', env, fetchFn: world().f })) === 'no_customer', 'portal without a customer');
{ const out = await portal({ token: 't', env, fetchFn: world({ row: { status: 'active', customer: 'cus_1' } }).f }); ok(out.url.includes('billing.stripe.com'), 'portal session URL'); }
{ const live = (id, created, extra = {}) => ({ id, status: 'trialing', created, customer: 'cus_1', items: { data: [] }, ...extra });
  const body = (w) => new URLSearchParams(w.db.stripe.filter((c) => c.url.endsWith('/v1/billing_portal/sessions')).at(-1).body);
  let w = world({ row: { status: 'trialing', customer: 'cus_1', subscription: 'sub_1' }, list: [live('sub_1', 10)] }); await portal({ token: 't', env, action: 'cancel', fetchFn: w.f });
  let q = body(w);
  ok(q.get('flow_data[type]') === 'subscription_cancel' && q.get('flow_data[subscription_cancel][subscription]') === 'sub_1' && q.get('flow_data[after_completion][redirect][return_url]').endsWith('?member=cancelled'), 'cancel goes straight to the cancel step');
  w = world({ row: { status: 'trialing', customer: 'cus_1', subscription: 'sub_new' }, list: [live('sub_new', 20, { cancel_at: 1799552558 }), live('sub_old', 10)] }); await portal({ token: 't', env, action: 'cancel', fetchFn: w.f });
  ok(body(w).get('flow_data[subscription_cancel][subscription]') === 'sub_old', 'stale row: cancel targets the duplicate that still bills, read from Stripe');
  w = world({ row: { status: 'trialing', customer: 'cus_1', subscription: 'sub_1' }, list: [live('sub_1', 10, { cancel_at: 1799552558 })] }); await portal({ token: 't', env, action: 'cancel', fetchFn: w.f });
  ok(!body(w).has('flow_data[type]'), 'already cancelled: plain portal');
  w = world({ row: { status: 'canceled', customer: 'cus_1', subscription: 'sub_1' }, list: [{ ...live('sub_1', 10), status: 'canceled' }] }); await portal({ token: 't', env, action: 'cancel', fetchFn: w.f });
  ok(!body(w).has('flow_data[type]'), 'not a member: plain portal (invoices)');
  w = world({ row: { status: 'trialing', customer: 'cus_1', subscription: 'sub_1' }, list: [live('sub_1', 10)], refuseFlow: true });
  const out = await portal({ token: 't', env, action: 'cancel', fetchFn: w.f });
  ok(out.url.includes('billing.stripe.com') && !body(w).has('flow_data[type]'), 'Stripe refuses the cancel step: falls back to the plain portal'); }

// missed webhook: Stripe has subscriptions the site never heard about
{ const trial = { id: 'sub_new', status: 'trialing', created: 20, customer: 'cus_1', cancel_at_period_end: false, trial_end: 1799552558, items: { data: [{ current_period_end: 1799552558, price: { id: 'price_y', recurring: { interval: 'year' } } }] } };
  const old = { id: 'sub_old', status: 'canceled', created: 10, customer: 'cus_1', items: { data: [] } };
  const w = world({ row: { status: 'none', customer: 'cus_1' }, list: [old, trial] });
  ok(await code(checkout({ body: { plan: 'monthly', rid: 'abcdefgh2' }, token: 't', env, fetchFn: w.f })) === 'already_member', 'checkout asks Stripe first: no second subscription');
  ok(w.db.saves.at(-1)?.p_subscription === 'sub_new' && w.db.saves.at(-1)?.p_status === 'trialing', 'and stores the live subscription');
  const w2 = world({ row: { status: 'none', customer: 'cus_1' }, list: [old, trial] });
  const out = await portal({ token: 't', env, action: 'sync', fetchFn: w2.f });
  ok(out.status === 'trialing' && w2.db.saves.at(-1)?.p_interval === 'year' && w2.db.saves.at(-1)?.p_trial_end === 1799552558, 'sync repairs the row from Stripe');
}
{ const a = { id: 'sub_a', status: 'trialing', created: 10, items: { data: [] } };
  const b = { id: 'sub_b', status: 'trialing', created: 20, cancel_at: 1799552558, items: { data: [] } };
  const { bestSub } = await import('../lib/members.js');
  ok(bestSub([b, a]).id === 'sub_a', 'a duplicate that will still charge is shown before a cancelled one');
  ok(bestSub([b]).id === 'sub_b', 'only a cancelled live one: show it (ending)'); }

// webhook
const now = Date.UTC(2027, 0, 5, 12) ;
const sign = (raw, t = Math.floor(now / 1000), secret = 'whsec_test') => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')}`;
const sub = (status, extra = {}) => ({ id: 'sub_1', customer: 'cus_1', status, metadata: { uid: UID }, cancel_at_period_end: false, trial_end: 1800000000, items: { data: [{ current_period_end: 1801000000, price: { id: 'price_m', recurring: { interval: 'month' } } }] }, ...extra });
const evt = (type, object) => JSON.stringify({ id: 'evt_' + Math.random(), type, data: { object } });
ok(verifySignature('{"a":1}', sign('{"a":1}'), 'whsec_test', now), 'valid signature accepted');
ok(!verifySignature('{"a":2}', sign('{"a":1}'), 'whsec_test', now), 'changed body rejected');
ok(!verifySignature('{"a":1}', sign('{"a":1}', Math.floor(now / 1000) - 600), 'whsec_test', now), 'old timestamp rejected');
ok(await code(webhook({ raw: '{}', sig: 't=1,v1=00', env, fetchFn: world().f, now })) === 'bad_signature', 'webhook with a bad signature');
{
  const w = world({ sub: sub('trialing') });
  const raw = evt('checkout.session.completed', { mode: 'subscription', subscription: 'sub_1', client_reference_id: UID });
  const out = await webhook({ raw, sig: sign(raw), env, fetchFn: w.f, now });
  const s = w.db.saves.at(-1);
  ok(out.saved === 'trialing' && s.p_status === 'trialing' && s.p_subscription === 'sub_1' && s.p_period_end === 1801000000 && s.p_interval === 'month', 'checkout completed: stores the subscription as Stripe reports it');
  ok(w.db.stripe.some((c) => c.url.endsWith('/v1/subscriptions/sub_1') && c.method === 'GET'), 'reads the subscription fresh from Stripe');
  // duplicate event and an older event after a newer one: the state always comes from the fresh subscription
  w.db.sub = sub('active');
  const old = evt('customer.subscription.updated', sub('trialing'));
  await webhook({ raw: old, sig: sign(old), env, fetchFn: w.f, now });
  ok(w.db.saves.at(-1).p_status === 'active', 'an older event cannot roll the status back');
  await webhook({ raw: old, sig: sign(old), env, fetchFn: w.f, now });
  ok(w.db.saves.at(-1).p_status === 'active', 'a duplicate event is harmless');
  w.db.sub = sub('canceled', { cancel_at_period_end: true });
  const del = evt('customer.subscription.deleted', { id: 'sub_1' });
  await webhook({ raw: del, sig: sign(del), env, fetchFn: w.f, now });
  ok(w.db.saves.at(-1).p_status === 'canceled' && w.db.saves.at(-1).p_cancel === true, 'cancellation stored');
}
{
  const w = world({ sub: sub('past_due', { metadata: {} }) });
  const raw = evt('invoice.payment_failed', { parent: { subscription_details: { subscription: 'sub_1' } } });
  await webhook({ raw, sig: sign(raw), env, fetchFn: w.f, now });
  ok(w.db.saves.at(-1).p_status === 'past_due' && w.db.saves.at(-1).p_uid === UID, 'failed payment: family found through the customer');
}
{
  const w = world({ sub: sub('active'), saveFails: true });
  const raw = evt('invoice.paid', { subscription: 'sub_1' });
  ok(await code(webhook({ raw, sig: sign(raw), env, fetchFn: w.f, now })) === 'save_failed', 'save failure returns an error so Stripe retries');
}
{ const raw = evt('charge.refunded', {}); const out = await webhook({ raw, sig: sign(raw), env, fetchFn: world().f, now }); ok(out.ignored === 'charge.refunded', 'other events ignored'); }
ok(subOf({ type: 'invoice.paid', data: { object: { subscription: 'sub_9' } } }) === 'sub_9', 'invoice subscription id (older API shape)');
// AI topics now follow the membership
{
  const w = world({ row: { status: 'trialing' } });
  const base = w.f;
  const f = async (url, init) => {
    if (url.includes('/rpc/bb_ai_month_total')) return json(0);
    if (url.includes('/rpc/bb_ai_my_today')) return json(0);
    if (url.includes('/rest/v1/bb_ai_usage')) return json(null, 201);
    if (url.includes('anthropic')) return json({ usage: {}, content: [{ type: 'tool_use', name: 'save_questions', input: { title_en: 'T', title_zh: 'T', questions: Array.from({ length: 6 }, (_, i) => ({ q_en: 'q' + i, q_zh: '', answer_en: 'a' + i, answer_zh: '', wrong: [{ en: 'x' + i }, { en: 'y' + i }, { en: 'z' + i }], why_en: '', why_zh: '' })) } }] });
    return base(url, init);
  };
  const out = await generate({ body: { topic: 'fractions', count: 10 }, token: 't', env, fetchFn: f }).catch((e) => e);
  ok(out && out.questions && out.questions.length === 6, 'a trialing member may make AI topics without being on the allow list');
  w.db.row = { status: 'canceled' };
  const e2 = await generate({ body: { topic: 'fractions', count: 10 }, token: 't', env, fetchFn: f }).catch((e) => e);
  ok(e2 && e2.code === 'not_member', 'a canceled family may not');
}
// invites
{ const REFERRER = '99999999-2222-3333-4444-555555555555';
  const credits = (w) => w.db.stripe.filter((c) => c.url.includes('/balance_transactions'));
  // checkout carries a valid invite code into the subscription, only for a first subscription
  let w = world();
  await checkout({ body: { plan: 'monthly', rid: 'abcdefgh7', ref: 'ab3cdef' }, token: 't', env, fetchFn: w.f });
  let q = new URLSearchParams(w.db.stripe.find((c) => c.url.endsWith('/v1/checkout/sessions')).body);
  ok(q.get('subscription_data[metadata][ref]') === 'AB3CDEF', 'invite code goes into the subscription metadata');
  w = world();
  await checkout({ body: { plan: 'monthly', rid: 'abcdefgh8', ref: 'bad code!' }, token: 't', env, fetchFn: w.f });
  q = new URLSearchParams(w.db.stripe.find((c) => c.url.endsWith('/v1/checkout/sessions')).body);
  ok(!q.has('subscription_data[metadata][ref]'), 'malformed code dropped');
  w = world({ row: { status: 'canceled', customer: 'cus_1', subscription: 'sub_old' }, list: [{ id: 'sub_old', status: 'canceled', created: 1, items: { data: [] } }] });
  await checkout({ body: { plan: 'monthly', rid: 'abcdefgh9', ref: 'AB3CDEF' }, token: 't', env, fetchFn: w.f });
  q = new URLSearchParams(w.db.stripe.find((c) => c.url.endsWith('/v1/checkout/sessions')).body);
  ok(!q.has('subscription_data[metadata][ref]'), 'returning family: no invite reward');
  // first paid invoice: both families credited once
  const refs = { codes: { AB3CDEF: REFERRER }, pairs: {}, customers: { [REFERRER]: 'cus_ref' } };
  w = world({ sub: sub('active', { metadata: { uid: UID, ref: 'AB3CDEF' } }), refs });
  const paid = evt('invoice.paid', { subscription: 'sub_1', billing_reason: 'subscription_create', amount_paid: 599 });
  let out = await webhook({ raw: paid, sig: sign(paid), env, fetchFn: w.f, now });
  const cr = credits(w);
  ok(out.invite?.referred === 'credited' && out.invite?.referrer === 'credited' && cr.length === 2, 'first payment: both families credited');
  ok(cr.some((c) => c.url.includes('/v1/customers/cus_1/') && new URLSearchParams(c.body).get('amount') === '-599' && c.idem === `bb-ref-${UID}-referred`), 'invited family: CA$5.99 credit, idempotent');
  ok(cr.some((c) => c.url.includes('/v1/customers/cus_ref/') && c.idem === `bb-ref-${UID}-referrer`), 'inviting family credited on its own customer');
  out = await webhook({ raw: paid, sig: sign(paid), env, fetchFn: w.f, now });
  ok(credits(w).length === 2, 'the same event again gives no second credit');
  // renewals and zero invoices never reward
  const w2 = world({ sub: sub('active', { metadata: { uid: UID, ref: 'AB3CDEF' } }), refs: { codes: { AB3CDEF: REFERRER }, pairs: {}, customers: {} } });
  const renew = evt('invoice.paid', { subscription: 'sub_1', billing_reason: 'subscription_cycle', amount_paid: 599 });
  await webhook({ raw: renew, sig: sign(renew), env, fetchFn: w2.f, now });
  ok(!credits(w2).length && !w2.db.rpcs.length, 'renewal: no invite reward');
  // self-invite is ignored by the database (the fake mirrors it)
  const w3 = world({ sub: sub('active', { metadata: { uid: UID, ref: 'SELFAB2' } }), refs: { codes: { SELFAB2: UID }, pairs: {}, customers: {} } });
  out = await webhook({ raw: paid, sig: sign(paid), env, fetchFn: w3.f, now });
  ok(out.invite?.invite === 'none' && !credits(w3).length, 'own code: no reward');
  // inviter had no Stripe customer: owed month is credited at its own first checkout
  const r4 = { codes: { AB3CDEF: REFERRER }, pairs: {}, customers: {} };
  const w4 = world({ sub: sub('active', { metadata: { uid: UID, ref: 'AB3CDEF' } }), refs: r4 });
  out = await webhook({ raw: paid, sig: sign(paid), env, fetchFn: w4.f, now });
  ok(out.invite?.referrer === 'pending' && credits(w4).length === 1, 'inviter without a customer: pending');
  const wR = world({ refs: { ...r4, pairs: { [UID]: { referrer: REFERRER, rd: true, rr: false } } } });
  // the inviter checks out (their uid is REFERRER in this world)
  const wf = async (url, init) => url.endsWith('/auth/v1/user') ? json({ id: REFERRER, email: 'dad@example.com' }) : wR.f(url, init);
  await checkout({ body: { plan: 'yearly', rid: 'abcdefgh10' }, token: 't', env, fetchFn: wf });
  const c5 = credits(wR);
  ok(c5.length === 1 && c5[0].idem === `bb-ref-${UID}-referrer` && wR.db.refs.pairs[UID].rr === true, 'owed month credited at the inviter\'s checkout'); }

if (fails) { console.log(fails, 'failed'); process.exit(1); } else console.log('check_members: all passed');
