// POST /api/gen: AI practice topic for a signed-in member family. Logic in lib/gen.js; spec docs/ai-topics.md.
// Needs ANTHROPIC_API_KEY, AI_ALLOW_EMAILS (beta members), optional AI_MONTHLY_USD, AI_DAILY_PER_FAMILY, AI_MODEL.
import { generate, GenError } from '../lib/gen.js';

export const config = { maxDuration: 120 };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  try {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const out = await generate({ body, token, env: process.env });
    res.status(200).json(out);
  } catch (e) {
    if (e instanceof GenError) {
      if (e.status >= 500) console.error('gen', e.code, e.detail || '');
      res.status(e.status).json({ error: e.code, detail: e.code === 'refused' ? e.detail : undefined });
    } else {
      console.error('gen crashed', e);
      res.status(500).json({ error: 'server' });
    }
  }
}
