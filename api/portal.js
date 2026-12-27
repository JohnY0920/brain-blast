// POST /api/portal {action?: 'cancel'|'sync'}: Stripe customer portal for the signed-in family. Logic: lib/members.js.
import { portal, PayError } from '../lib/members.js';
import { reply } from '../lib/http.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' });
  try {
    let body = req.body || {};
    if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { body = {}; } }
    const action = body && ['cancel', 'sync'].includes(body.action) ? body.action : '';
    reply(res, 200, await portal({ token: String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''), env: process.env, action }));
  }
  catch (e) {
    if (e instanceof PayError) { if (e.status >= 500) console.error('portal', e.code, e.detail || ''); return reply(res, e.status, { error: e.code }); }
    console.error('portal crashed', e); reply(res, 500, { error: 'server' });
  }
}
