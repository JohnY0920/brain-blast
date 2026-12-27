// POST /api/stripe-webhook: Stripe events about family subscriptions. Reads the raw body for the signature check.
// Logic: lib/members.js (webhook). A failure returns 500 so Stripe retries.
import { webhook, PayError } from '../lib/members.js';
import { reply } from '../lib/http.js';
export const config = { api: { bodyParser: false } };
async function rawBody(req) {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  const chunks = []; for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  return Buffer.concat(chunks).toString('utf8');
}
export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' });
  try { reply(res, 200, await webhook({ raw: await rawBody(req), sig: req.headers['stripe-signature'], env: process.env })); }
  catch (e) {
    if (e instanceof PayError) { console.error('webhook', e.code, e.detail || ''); return reply(res, e.status, { error: e.code }); }
    console.error('webhook crashed', e); reply(res, 500, { error: 'server' });
  }
}
