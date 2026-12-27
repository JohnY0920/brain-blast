// Weekly email report for member families. Spec: docs/parent.md ("Weekly email"); SQL: docs/weekly.sql.
// Pure logic with injected fetch and env so tests/check_weekly.mjs runs it without the network.
// The cron job (GET /api/weekly with Vercel's CRON_SECRET) asks Supabase for the families due a report through the
// security-definer function bb_weekly_batch (shared secret MEMBER_SYNC_SECRET, no service key), builds each report from
// that family's cloud save and sends it with Resend (RESEND_API_KEY). Every email has a signed one-click unsubscribe link.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { SB_URL, SB_KEY } from './gen.js';
import { SITE } from './members.js';

export class WeeklyError extends Error {
  constructor(status, code, detail) { super(code); this.status = status; this.code = code; this.detail = detail; }
}
const DAY = 864e5;
const SUBJ = {
  math: ['Math', '数学'], life: ['Clock & money', '生活数学'], zh: ['Chinese characters', '中文认字'], py: ['Pinyin & tones', '拼音声调'],
  ci: ['Measure words', '量词·反义词'], spell: ['Spelling', '英文拼写'], fr: ['French', '法语'], jp: ['Japanese', '日语'], sci: ['Science', '科学'],
  geo: ['Geography & flags', '地理国旗'], biz: ['Tech & business', '名人·公司·商业'], theory: ['Music theory', '乐理'], ear: ['Ear training', '练耳'],
  sight: ['Sight reading', '视奏'], custom: ['My topics', '我的主题'],
};
// free outside resources per subject (checked to exist; no ads required to use). Keep in sync with LEARN_RES in src/app.html.
export const RES = {
  math: ['Khan Academy math', 'https://www.khanacademy.org/math'],
  sci: ['Khan Academy science', 'https://www.khanacademy.org/science'],
  theory: ['musictheory.net lessons', 'https://www.musictheory.net/lessons'],
  ear: ['musictheory.net exercises', 'https://www.musictheory.net/exercises'],
  sight: ['musictheory.net exercises', 'https://www.musictheory.net/exercises'],
  geo: ['Seterra map games', 'https://www.geoguessr.com/l/wor'],
};
const qText = (q) => (String(q?.q || '') + (q?.big ? ' ' + q.big : '')).trim();
const qAns = (q) => { try { if (Array.isArray(q?.choices) && Number.isInteger(q.ans) && q.choices[q.ans]) return String(q.choices[q.ans].t || ''); if (q?.ans != null && typeof q.ans !== 'object') return String(q.ans); } catch { /* ignore */ } return ''; };
/** Next steps for one child, in priority order (at most 3). Each: {k, sid?, n?} for renderers to word. */
export function tipsFor(s) {
  const t = [];
  if (s.practise) t.push({ k: 'weak', sid: s.practise.sid, acc: s.practise.acc });
  if (s.due) t.push({ k: 'review', n: s.due });
  const strong = s.subjects.filter((x) => x.n >= 3 && x.acc >= 0.9).sort((a, b) => b.acc - a.acc)[0];
  if (strong) t.push({ k: 'up', sid: strong.sid });
  if (s.rounds < 3) t.push({ k: 'habit' });
  return t.slice(0, 3);
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = (t) => new Date(t).toISOString().slice(0, 10);

/** One family's numbers for the 7 days before `now` (and the 7 before that, to compare). */
export function weekStats(keys, now = Date.now()) {
  const k = keys || {};
  const removed = new Set((k.mq_settings?.removed) || []);
  const kids = ((k.mq_settings?.guests) || []).filter((g) => g && g.id && !removed.has(g.id) && !g.adult);
  const rows = Array.isArray(k.mq_rounds) ? k.mq_rounds : [];
  const from = now - 7 * DAY, prev = now - 14 * DAY;
  const days = Array.from({ length: 7 }, (_, i) => ymd(now - (i + 1) * DAY));
  return kids.map((g) => {
    const mine = rows.filter((r) => r && r.kid === g.id && r.total > 0 && r.ts < now);
    const wk = mine.filter((r) => r.ts >= from), pw = mine.filter((r) => r.ts >= prev && r.ts < from);
    const acc = (a) => (a.length ? a.reduce((x, r) => x + r.score, 0) / a.reduce((x, r) => x + r.total, 0) : null);
    const by = {};
    for (const r of wk) { const o = (by[r.subject] ||= { n: 0, sc: 0, tot: 0, maxLv: 0 }); o.n++; o.sc += r.score; o.tot += r.total; o.maxLv = Math.max(o.maxLv, r.level || 0); }
    let secs = 0;
    for (const dev of Object.values(k.mq_usage || {})) { const kd = dev && dev[g.id]; if (!kd) continue; for (const d of days) secs += (kd[d]?.s) || 0; }
    const wrong = k.mq_wrong?.[g.id]?.list || [];
    const top = wrong.slice().sort((a, b) => (b.x || 1) - (a.x || 1) || (b.ts || 0) - (a.ts || 0)).slice(0, 5)
      .map((w) => ({ sid: w.sid, q: qText(w.q).slice(0, 90), a: qAns(w.q).slice(0, 40), x: w.x || 1 })).filter((w) => w.q);
    const due = wrong.filter((w) => !w.due || w.due <= now).length;
    const subjects = Object.entries(by).map(([sid, o]) => ({ sid, n: o.n, acc: o.sc / o.tot, maxLv: o.maxLv })).sort((a, b) => b.n - a.n);
    const practise = subjects.filter((s) => s.n >= 2).sort((a, b) => a.acc - b.acc)[0] || null;
    return {
      id: g.id, name: String(g.name || '').slice(0, 12), minutes: Math.round(secs / 60), rounds: wk.length, prevRounds: pw.length,
      acc: acc(wk), prevAcc: acc(pw), perfect: wk.filter((r) => r.score === r.total).length,
      subjects, practise: practise && practise.acc < 0.8 ? practise : null, mistakes: wrong.length, due, top,
    };
  }).map((s) => ({ ...s, tips: tipsFor(s) }));
}

const pct = (x) => (x == null ? '–' : Math.round(x * 100) + '%');
const resLink = (sid, lang) => { const r = RES[sid]; return r ? ` ${lang === 'zh' ? '可以配合：' : 'Also good: '}<a href="${r[1]}" style="color:#1f4e9c">${esc(r[0])}</a>` : ''; };
/** One next-step line (HTML). */
export function tipHtml(x, lang = 'en') {
  const t = T(lang), L = lang === 'zh' ? 1 : 0, nm = (sid) => `<b>${esc((SUBJ[sid] || [sid, sid])[L])}</b>`;
  if (x.k === 'weak') return t(`${nm(x.sid)} was the hardest this week (${pct(x.acc)}). Stay at the same level in Brain Blast until rounds reach 9/10, then move up.`, `${nm(x.sid)} 这周最难（正确率 ${pct(x.acc)}）。在 Brain Blast 里先停在同一个等级，连续拿到 9/10 再升级。`) + resLink(x.sid, lang);
  if (x.k === 'review') return t(`${x.n} ${x.n > 1 ? 'mistakes are' : 'mistake is'} due for review. They come back in practice rounds; 5 minutes together on the list below helps too.`, `有 ${x.n} 道错题该复习了。练习时会自动再出；也可以花 5 分钟和孩子一起看看下面的错题。`);
  if (x.k === 'up') return t(`${nm(x.sid)} looks easy now (90%+). Try the next level up.`, `${nm(x.sid)} 现在很熟练（90% 以上），可以试试高一级。`) + resLink(x.sid, lang);
  if (x.k === 'habit') return t('Only a few rounds this week. One round a day (about 3 minutes) keeps things fresh.', '这周练得不多。每天一轮（大约 3 分钟）就能保持手感。');
  return '';
}
const T = (lang) => (en, zh) => (lang === 'zh' ? zh : en);

/** Subject, HTML and plain text of one family's email. */
export function renderEmail(stats, { lang = 'en', unsubUrl = '', now = Date.now() } = {}) {
  const t = T(lang), L = lang === 'zh' ? 1 : 0;
  const end = new Date(now - DAY), start = new Date(now - 7 * DAY);
  const fmt = (d) => d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-CA', { month: 'short', day: 'numeric' });
  const range = `${fmt(start)} – ${fmt(end)}`;
  const active = stats.filter((s) => s.rounds || s.minutes);
  const subject = t(`Brain Blast weekly report · ${range}`, `Brain Blast 每周报告 · ${range}`);
  const delta = (a, b, unit) => { if (a == null || b == null) return ''; const d = unit === '%' ? Math.round((a - b) * 100) : a - b; if (!d) return ''; return ` <span style="color:${d > 0 ? '#1a8a4a' : '#c0392b'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}${unit === '%' ? '' : ''}</span>`; };
  const kidHtml = (s) => {
    if (!s.rounds && !s.minutes) return `<h2 style="font:700 18px Arial,sans-serif;margin:24px 0 4px">${esc(s.name)}</h2><p style="margin:0;color:#555">${t('No practice this week.', '这周没有练习。')}</p>`;
    const rowsHtml = s.subjects.map((x) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${esc((SUBJ[x.sid] || [x.sid, x.sid])[L])}</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right">${t(`${x.n} rounds`, `${x.n} 轮`)}</td><td style="padding:6px 0 6px 12px;border-bottom:1px solid #eee;text-align:right;font-weight:700">${pct(x.acc)}</td></tr>`).join('');
    return `<h2 style="font:700 18px Arial,sans-serif;margin:24px 0 8px">${esc(s.name)}</h2>
<table role="presentation" style="width:100%;border-collapse:collapse;font:14px Arial,sans-serif"><tr>
<td style="background:#f2f6fb;border-radius:10px;padding:10px;text-align:center;width:25%"><b style="font-size:20px">${s.minutes}</b><br><span style="color:#666;font-size:12px">${t('minutes', '分钟')}</span></td><td style="width:6px"></td>
<td style="background:#f2f6fb;border-radius:10px;padding:10px;text-align:center;width:25%"><b style="font-size:20px">${s.rounds}</b>${delta(s.rounds, s.prevRounds)}<br><span style="color:#666;font-size:12px">${t('rounds', '轮练习')}</span></td><td style="width:6px"></td>
<td style="background:#f2f6fb;border-radius:10px;padding:10px;text-align:center;width:25%"><b style="font-size:20px">${pct(s.acc)}</b>${delta(s.acc, s.prevAcc, '%')}<br><span style="color:#666;font-size:12px">${t('right answers', '正确率')}</span></td><td style="width:6px"></td>
<td style="background:#f2f6fb;border-radius:10px;padding:10px;text-align:center;width:25%"><b style="font-size:20px">${s.perfect}</b><br><span style="color:#666;font-size:12px">${t('perfect rounds', '满分轮')}</span></td></tr></table>
${rowsHtml ? `<table role="presentation" style="width:100%;border-collapse:collapse;font:14px Arial,sans-serif;margin-top:10px">${rowsHtml}</table>` : ''}
${s.tips.length ? `<h3 style="font:700 15px Arial,sans-serif;margin:16px 0 4px">${t('Suggested next steps', '学习建议')}</h3><ul style="margin:0;padding-left:20px;font:14px/1.5 Arial,sans-serif">${s.tips.map((x) => `<li style="margin:4px 0">${tipHtml(x, lang)}</li>`).join('')}</ul>` : ''}
${s.top.length ? `<h3 style="font:700 15px Arial,sans-serif;margin:16px 0 4px">${t('Mistakes to go over together', '一起看看这些错题')}</h3><table role="presentation" style="width:100%;border-collapse:collapse;font:14px Arial,sans-serif">${s.top.map((w) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${esc(w.q)}${w.a ? `<br><span style="color:#1a8a4a">${t('Answer', '答案')}: ${esc(w.a)}</span>` : ''}</td><td style="padding:6px 0 6px 10px;border-bottom:1px solid #eee;text-align:right;color:#888;white-space:nowrap">${esc((SUBJ[w.sid] || [w.sid, w.sid])[L])}${w.x > 1 ? ` · ${t(`${w.x}× wrong`, `错 ${w.x} 次`)}` : ''}</td></tr>`).join('')}</table>${s.mistakes > s.top.length ? `<p style="margin:6px 0 0;color:#888;font-size:13px">${t(`${s.mistakes} saved in all; Brain Blast brings them back in review rounds.`, `一共 ${s.mistakes} 道，Brain Blast 会在复习时再出这些题。`)}</p>` : ''}` : ''}`;
  };
  const intro = active.length
    ? t('Here is what your family practised in Brain Blast this week.', '这是你家孩子这周在 Brain Blast 的练习情况。')
    : t('Nobody practised in Brain Blast this week. A few minutes a day keeps the streak going.', '这周还没有人练习。每天几分钟就能保持节奏。');
  const html = `<!doctype html><html><body style="margin:0;background:#f6f7f9"><div style="max-width:560px;margin:0 auto;padding:24px;background:#fff;font:15px/1.5 Arial,sans-serif;color:#1b2233">
<p style="margin:0 0 4px;font-weight:700;color:#1f4e9c">Brain Blast</p><h1 style="font:700 22px Arial,sans-serif;margin:0 0 6px">${t('Weekly report', '每周报告')}</h1><p style="margin:0 0 4px;color:#666">${range}</p>
<p style="margin:12px 0 0">${intro}</p>${stats.map(kidHtml).join('')}
<p style="margin:24px 0 0"><a href="${SITE}/" style="display:inline-block;background:#1f4e9c;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-weight:700">${t('Open Brain Blast', '打开 Brain Blast')}</a></p>
<p style="margin:24px 0 0;font-size:12px;color:#888">${t('You get this because the weekly email is on in the parent area of your Brain Blast family membership.', '你收到这封邮件，是因为在 Brain Blast 家庭会员的家长区里开启了每周邮件。')}${unsubUrl ? ` <a href="${esc(unsubUrl)}" style="color:#888">${t('Turn off the weekly email', '关闭每周邮件')}</a>` : ''}</p>
</div></body></html>`;
  const text = [t('Brain Blast weekly report', 'Brain Blast 每周报告'), range, '', intro, '', ...stats.map((s) => !s.rounds && !s.minutes
    ? `${s.name}: ${t('no practice this week', '这周没有练习')}`
    : [`${s.name}: ${s.minutes} ${t('min', '分钟')}, ${s.rounds} ${t('rounds', '轮')}, ${pct(s.acc)} ${t('right', '正确')}, ${s.perfect} ${t('perfect', '满分')}`,
      ...s.tips.map((x) => '- ' + tipHtml(x, lang).replace(/<[^>]+>/g, '')),
      ...s.top.map((w) => `  * ${w.q}${w.a ? ` -> ${w.a}` : ''}`)].join('\n')), '',
  `${SITE}/`, unsubUrl ? `${t('Turn off', '关闭')}: ${unsubUrl}` : ''].join('\n');
  return { subject, html, text };
}

/** The signed token in the unsubscribe link (the family id, signed with MEMBER_SYNC_SECRET). */
export const unsubSig = (uid, secret) => createHmac('sha256', String(secret)).update('weekly-off:' + uid).digest('hex').slice(0, 32);
export function unsubUrl(uid, secret) { return `${SITE}/api/weekly?off=${encodeURIComponent(uid)}&sig=${unsubSig(uid, secret)}`; }
export function checkUnsub(uid, sig, secret) {
  if (!/^[0-9a-f-]{36}$/i.test(String(uid || '')) || !/^[0-9a-f]{32}$/.test(String(sig || '')) || !secret) return false;
  const want = unsubSig(uid, secret);
  return timingSafeEqual(Buffer.from(want), Buffer.from(String(sig)));
}

async function sbRpc(fetchFn, fn, args, token) {
  const r = await fetchFn(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${token || SB_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}),
  });
  if (!r.ok) throw new WeeklyError(503, 'db_failed', `${fn} ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}
function need(env, ...names) { for (const n of names) if (!env[n]) throw new WeeklyError(503, 'not_configured', n); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Cron run: email every family that is due. Returns counts. */
export async function runWeekly({ env, fetchFn = fetch, now = Date.now(), pause = 600 }) {
  need(env, 'MEMBER_SYNC_SECRET', 'RESEND_API_KEY');
  const rows = (await sbRpc(fetchFn, 'bb_weekly_batch', { p_secret: env.MEMBER_SYNC_SECRET, p_limit: 80 })) || [];
  const from = env.REPORT_FROM || 'Brain Blast <reports@brainblast.online>';
  let sent = 0, failed = 0, skipped = 0;
  for (const row of rows) {
    const keys = row?.data?.keys || {};
    const stats = weekStats(keys, now);
    if (!row.email || !stats.length) { skipped++; continue; }
    const lang = row.lang === 'zh' ? 'zh' : 'en';
    const unsub = unsubUrl(row.uid, env.MEMBER_SYNC_SECRET);
    const mail = renderEmail(stats, { lang, unsubUrl: unsub, now });
    const r = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `bb-weekly-${row.uid}-${ymd(now)}` },
      body: JSON.stringify({ from, to: [row.email], subject: mail.subject, html: mail.html, text: mail.text,
        headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }),
    });
    if (r.ok) { sent++; await sbRpc(fetchFn, 'bb_weekly_server', { p_secret: env.MEMBER_SYNC_SECRET, p_uid: row.uid, p_what: 'sent' }); }
    else failed++;
    if (pause) await sleep(pause); // Resend allows a few requests a second
  }
  return { due: rows.length, sent, failed, skipped };
}

/** The signed-in parent's own report as it would be emailed (the parent area's "Preview"). */
export async function previewWeekly({ token, lang = 'en', fetchFn = fetch, now = Date.now() }) {
  if (!token) throw new WeeklyError(401, 'sign_in');
  const ur = await fetchFn(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
  if (!ur.ok) throw new WeeklyError(401, 'sign_in');
  const user = await ur.json();
  const pr = await fetchFn(`${SB_URL}/rest/v1/bb_progress?select=data&user_id=eq.${encodeURIComponent(user.id)}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
  const rows = pr.ok ? await pr.json().catch(() => []) : [];
  const keys = rows?.[0]?.data?.keys || {};
  return renderEmail(weekStats(keys, now), { lang: lang === 'zh' ? 'zh' : 'en', now });
}

/** One-click unsubscribe from the link in the email. */
export async function unsubscribe({ uid, sig, env, fetchFn = fetch }) {
  need(env, 'MEMBER_SYNC_SECRET');
  if (!checkUnsub(uid, sig, env.MEMBER_SYNC_SECRET)) throw new WeeklyError(400, 'bad_link');
  await sbRpc(fetchFn, 'bb_weekly_server', { p_secret: env.MEMBER_SYNC_SECRET, p_uid: uid, p_what: 'off' });
  return { off: true };
}
