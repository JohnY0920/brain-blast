// POST /api/checkout {plan: 'monthly'|'yearly', rid}: Stripe hosted Checkout for the signed-in family. Logic: lib/members.js.
import { checkout, PayError } from '../lib/members.js';
import { reply } from '../lib/http.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    reply(res, 200, await checkout({ body, token: String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''), env: process.env }));
  } catch (e) { fail(res, e); }
}
function fail(res, e) {
  if (e instanceof PayError) { if (e.status >= 500) console.error('checkout', e.code, e.detail || ''); return reply(res, e.status, { error: e.code }); }
  console.error('checkout crashed', e); reply(res, 500, { error: 'server' });
}
