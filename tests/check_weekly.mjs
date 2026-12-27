// Checks lib/weekly.js (weekly email report) against fake Supabase and Resend. No network.
import { weekStats, renderEmail, runWeekly, previewWeekly, unsubscribe, unsubUrl, checkUnsub, WeeklyError } from '../lib/weekly.js';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const json = (v, status = 200) => ({ ok: status < 400, status, json: async () => v });
const NOW = Date.UTC(2027, 0, 10, 13);
const DAY = 864e5;
const UID = '11111111-2222-3333-4444-555555555555';
const ymd = (t) => new Date(t).toISOString().slice(0, 10);
function keys() {
  const rows = [];
  for (let i = 0; i < 10; i++) rows.push({ id: 'a' + i, kid: 'g_ava', ts: NOW - (i * 0.6 + 0.2) * DAY, subject: i % 2 ? 'math' : 'zh', level: 3, score: i % 2 ? 9 : 5, total: 10 });
  for (let i = 0; i < 4; i++) rows.push({ id: 'p' + i, kid: 'g_ava', ts: NOW - (8 + i) * DAY, subject: 'math', level: 3, score: 6, total: 10 });
  rows.push({ id: 'x', kid: 'g_old', ts: NOW - DAY, subject: 'math', level: 1, score: 10, total: 10 });
  const usage = { dev1: { g_ava: { [ymd(NOW - DAY)]: { s: 900 }, [ymd(NOW - 2 * DAY)]: { s: 600 } } }, dev2: { g_ava: { [ymd(NOW - DAY)]: { s: 300 } } } };
  return {
    mq_settings: { guests: [{ id: 'g_ava', name: 'Ava<b>' }, { id: 'g_leo', name: 'Leo' }, { id: 'g_old', name: 'Old' }, { id: 'g_mom', name: 'Mom', adult: true }], removed: ['g_old'] },
    mq_rounds: rows, mq_usage: usage,
    mq_wrong: { g_ava: { list: [{ sid: 'zh', due: NOW - 1, x: 3, ts: NOW - DAY, q: { kind: 'choice', q: 'How is this character read?', big: '森', choices: [{ t: 'sēn' }, { t: 'mù' }], ans: 0 } }, { sid: 'math', due: NOW + DAY, x: 1, ts: NOW, q: { q: '7 × 8', ans: 56 } }], m: {} } },
  };
}
// stats
{ const st = weekStats(keys(), NOW);
  ok(st.length === 2 && st[0].name === 'Ava<b>' && st[1].name === 'Leo', 'kids: removed and adult players left out');
  const a = st[0];
  ok(a.rounds === 10 && a.prevRounds === 4 && a.perfect === 0, 'rounds this week and the week before');
  ok(Math.abs(a.acc - 0.7) < 1e-9 && Math.abs(a.prevAcc - 0.6) < 1e-9, 'accuracy this week and last');
  ok(a.minutes === 30, 'minutes added up over devices and days');
  ok(a.practise && a.practise.sid === 'zh', 'weakest subject suggested');
  ok(a.mistakes === 2 && a.due === 1, 'mistakes saved and due');
  ok(st[1].rounds === 0, 'a kid with no practice'); }
// email
{ const st = weekStats(keys(), NOW);
  const m = renderEmail(st, { lang: 'en', unsubUrl: 'https://brainblast.online/api/weekly?off=x&sig=y', now: NOW });
  ok(m.subject.startsWith('Brain Blast weekly report'), 'subject');
  ok(m.html.includes('Ava&lt;b&gt;') && !m.html.includes('Ava<b>'), 'player names are escaped');
  ok(m.html.includes('No practice this week') && m.html.includes('Turn off the weekly email') && m.html.includes('Suggested next steps') && m.html.includes('was the hardest'), 'sections and unsubscribe link');
  ok(m.html.includes('Mistakes to go over together') && m.html.includes('How is this character read? 森') && m.html.includes('Answer: sēn') && m.html.includes('Answer: 56') && m.html.includes('3× wrong'), 'mistakes with the right answers, most missed first');
  ok(m.html.indexOf('How is this character') < m.html.indexOf('7 × 8'), 'most-missed mistake listed first');
  ok(m.html.includes('1 mistake is due'), 'review tip when mistakes are due');
  ok(m.text.includes('Ava<b>: 30 min, 10 rounds, 70% right'), 'plain text version');
  const z = renderEmail(st, { lang: 'zh', now: NOW });
  ok(z.subject.startsWith('Brain Blast 每周报告') && z.html.includes('学习建议') && z.html.includes('一起看看这些错题') && z.html.includes('中文认字'), 'Chinese email'); }
// tips and resources
{ const { tipsFor, tipHtml } = await import('../lib/weekly.js');
  const s = { practise: { sid: 'math', acc: 0.5 }, due: 0, subjects: [{ sid: 'theory', n: 4, acc: 0.95 }, { sid: 'math', n: 3, acc: 0.5 }], rounds: 7 };
  const t = tipsFor(s); ok(t.map((x) => x.k).join() === 'weak,up', 'tips: weak subject, then ready to move up');
  ok(tipHtml(t[0]).includes('https://www.khanacademy.org/math') && tipHtml(t[1]).includes('https://www.musictheory.net/lessons'), 'tips link a free resource where there is one');
  ok(!tipHtml({ k: 'weak', sid: 'zh', acc: 0.4 }).includes('href'), 'no link for a subject without a checked resource');
  ok(tipsFor({ practise: null, due: 0, subjects: [], rounds: 1 })[0].k === 'habit', 'few rounds: daily habit tip'); }
// unsubscribe link
{ const u = unsubUrl(UID, 's3cret'); const q = new URL(u).searchParams;
  ok(checkUnsub(q.get('off'), q.get('sig'), 's3cret'), 'signed link checks out');
  ok(!checkUnsub(q.get('off'), q.get('sig'), 'other') && !checkUnsub('22222222-2222-3333-4444-555555555555', q.get('sig'), 's3cret'), 'wrong secret or family fails');
  const calls = [];
  const f = async (url, init) => { calls.push({ url, body: init?.body }); return json(null, 204); };
  await unsubscribe({ uid: q.get('off'), sig: q.get('sig'), env: { MEMBER_SYNC_SECRET: 's3cret' }, fetchFn: f });
  ok(calls.length === 1 && calls[0].url.endsWith('/rpc/bb_weekly_server') && JSON.parse(calls[0].body).p_what === 'off', 'unsubscribe switches it off');
  let code = ''; try { await unsubscribe({ uid: UID, sig: 'f'.repeat(32), env: { MEMBER_SYNC_SECRET: 's3cret' }, fetchFn: f }); } catch (e) { code = e instanceof WeeklyError ? e.code : 'crash'; }
  ok(code === 'bad_link', 'forged link refused'); }
// cron run
{ const env = { MEMBER_SYNC_SECRET: 'sync', RESEND_API_KEY: 're_x' };
  const calls = []; let resendFails = false;
  const f = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith('/rpc/bb_weekly_batch')) { const a = JSON.parse(init.body); if (a.p_secret !== 'sync') return json({}, 400); return json([{ uid: UID, email: 'mom@example.com', lang: 'zh', data: { v: 1, keys: keys() } }, { uid: '33333333-2222-3333-4444-555555555555', email: 'x@example.com', lang: 'en', data: { v: 1, keys: {} } }]); }
    if (url === 'https://api.resend.com/emails') return resendFails ? json({}, 500) : json({ id: 'em_1' });
    if (url.endsWith('/rpc/bb_weekly_server')) return json(null, 204);
    return json({}, 404);
  };
  let out = await runWeekly({ env, fetchFn: f, now: NOW, pause: 0 });
  ok(out.due === 2 && out.sent === 1 && out.skipped === 1 && out.failed === 0, 'one sent, a family with no players skipped');
  const mail = calls.find((c) => c.url === 'https://api.resend.com/emails');
  const body = JSON.parse(mail.init.body);
  ok(body.to[0] === 'mom@example.com' && body.subject.includes('每周报告') && mail.init.headers.Authorization === 'Bearer re_x', 'email to the account address, in the chosen language, with the Resend key');
  ok(body.headers['List-Unsubscribe'].includes('/api/weekly?off=') && body.headers['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click', 'one-click unsubscribe headers');
  ok(mail.init.headers['Idempotency-Key'] === `bb-weekly-${UID}-${ymd(NOW)}`, 'idempotency key per family per day');
  ok(calls.some((c) => c.url.endsWith('/rpc/bb_weekly_server') && JSON.parse(c.init.body).p_what === 'sent'), 'marked sent');
  calls.length = 0; resendFails = true;
  out = await runWeekly({ env, fetchFn: f, now: NOW, pause: 0 });
  ok(out.failed === 1 && !calls.some((c) => c.url.endsWith('/rpc/bb_weekly_server')), 'failed send is not marked sent (tried again next run)');
  let code = ''; try { await runWeekly({ env: { MEMBER_SYNC_SECRET: 'sync' }, fetchFn: f }); } catch (e) { code = e.code; }
  ok(code === 'not_configured', 'no Resend key: not configured'); }
// preview
{ const f = async (url) => url.endsWith('/auth/v1/user') ? json({ id: UID, email: 'mom@example.com' }) : url.includes('/rest/v1/bb_progress') ? json([{ data: { v: 1, keys: keys() } }]) : json({}, 404);
  const p = await previewWeekly({ token: 't', lang: 'en', fetchFn: f, now: NOW });
  ok(p.html.includes('Weekly report') && p.html.includes('Ava&lt;b&gt;') && !p.html.includes('Turn off the weekly email'), 'preview of the own report');
  let code = ''; try { await previewWeekly({ token: '', fetchFn: f }); } catch (e) { code = e.code; }
  ok(code === 'sign_in', 'preview needs a session'); }
console.log(fails ? `check_weekly: ${fails} failed` : 'check_weekly: all passed');
process.exit(fails ? 1 : 0);
