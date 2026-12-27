// /api/weekly: the weekly email report (lib/weekly.js, docs/parent.md).
//   GET  with "Authorization: Bearer CRON_SECRET" (the Vercel cron job in vercel.json): email every family that is due.
//   GET  ?off=<uid>&sig=<sig> (link in the email) or POST to the same URL (one-click unsubscribe): switch the email off.
//   POST {action:'preview', lang} with the parent's Supabase session token: that family's report as HTML.
import { runWeekly, previewWeekly, unsubscribe, WeeklyError } from '../lib/weekly.js';
import { reply } from '../lib/http.js';
export const config = { maxDuration: 60 };
const page = (res, status, en, zh) => {
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(status).send(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brain Blast</title><body style="font:16px/1.5 Arial,sans-serif;max-width:480px;margin:40px auto;padding:0 20px;color:#1b2233"><p style="font-weight:700;color:#1f4e9c">Brain Blast</p><p>${en}</p><p>${zh}</p><p><a href="/">brainblast.online</a></p></body>`);
};
export default async function handler(req, res) {
  const q = req.query || {};
  try {
    if (q.off) {
      await unsubscribe({ uid: String(q.off), sig: String(q.sig || ''), env: process.env });
      return page(res, 200, 'The weekly email is off. You can switch it on again in the parent area.', '每周邮件已关闭。可以在家长区重新打开。');
    }
    if (req.method === 'GET') {
      const want = process.env.CRON_SECRET;
      if (!want || req.headers.authorization !== `Bearer ${want}`) return reply(res, 401, { error: 'not_allowed' });
      const out = await runWeekly({ env: process.env });
      console.log('weekly', JSON.stringify(out));
      return reply(res, 200, out);
    }
    if (req.method === 'POST') {
      let body = req.body || {};
      if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { body = {}; } }
      if (body.action !== 'preview') return reply(res, 400, { error: 'bad_request' });
      const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      return reply(res, 200, await previewWeekly({ token, lang: body.lang }));
    }
    return reply(res, 405, { error: 'method' });
  } catch (e) {
    if (e instanceof WeeklyError) {
      if (e.status >= 500) console.error('weekly', e.code, e.detail || '');
      if (q.off) return page(res, e.status, "That link didn't work. Switch the weekly email off in the parent area instead.", '链接无效。请在家长区关闭每周邮件。');
      return reply(res, e.status, { error: e.code });
    }
    console.error('weekly crashed', e); reply(res, 500, { error: 'server' });
  }
}
