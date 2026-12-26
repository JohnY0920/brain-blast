// Checks lib/gen.js (AI practice topics) against fake Supabase and Claude responses. No network.
import { generate, GenError, cleanQuestions, readBody, costOf } from '../lib/gen.js';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const json = (v, status = 200) => ({ ok: status < 400, status, json: async () => v });
const Q = (i) => ({ q_en: `Question ${i}?`, q_zh: `问题${i}？`, answer_en: `right ${i}`, answer_zh: `对${i}`, wrong: [{ en: `a${i}`, zh: `甲${i}` }, { en: `b${i}`, zh: `乙${i}` }, { en: `c${i}`, zh: `丙${i}` }], why_en: 'Because.', why_zh: '因为。' });
function fake(o = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith('/auth/v1/user')) return o.user === null ? json({}, 401) : json(o.user || { id: 'u1', email: 'Mom@Example.com' });
    if (url.endsWith('/rpc/bb_ai_month_total')) return o.noSql ? json({}, 404) : json(o.spent ?? 1.5);
    if (url.endsWith('/rpc/bb_ai_my_today')) return o.noSql ? json({}, 404) : json(o.today ?? 0);
    if (url.endsWith('/rest/v1/bb_ai_usage')) return json(null, 201);
    if (url.includes('api.anthropic.com')) {
      if (o.aiStatus) return json({}, o.aiStatus);
      const input = o.input || { title_en: 'Habitats', title_zh: '栖息地', questions: Array.from({ length: 10 }, (_, i) => Q(i)) };
      return json({ usage: { input_tokens: 1000, output_tokens: 5000 }, content: [{ type: 'tool_use', name: 'save_questions', input }] });
    }
    return json({}, 404);
  };
  f.calls = calls;
  return f;
}
const env = { ANTHROPIC_API_KEY: 'k', AI_ALLOW_EMAILS: 'dad@example.com, mom@example.com', AI_MONTHLY_USD: '15' };
const body = { topic: 'Grade 4 habitats', grade: 'grade 4', lang: 'both', count: 10 };
async function code(args) { try { await generate(args); return 'none'; } catch (e) { return e instanceof GenError ? e.code : 'crash:' + e.message; } }

ok(await code({ body, token: 't', env: {}, fetchFn: fake() }) === 'not_configured', 'no key: not configured');
ok(await code({ body, token: '', env, fetchFn: fake() }) === 'sign_in', 'no token: sign in');
ok(await code({ body, token: 't', env, fetchFn: fake({ user: null }) }) === 'sign_in', 'bad token: sign in');
ok(await code({ body, token: 't', env, fetchFn: fake({ user: { id: 'u2', email: 'other@x.com' } }) }) === 'not_member', 'not on the list: not a member');
ok(await code({ body, token: 't', env, fetchFn: fake({ noSql: true }) }) === 'not_set_up', 'budget functions missing: refuse');
ok(await code({ body, token: 't', env, fetchFn: fake({ spent: 15 }) }) === 'month_budget', 'monthly budget used up');
ok(await code({ body, token: 't', env, fetchFn: fake({ today: 10 }) }) === 'day_limit', 'daily limit reached');
ok(await code({ body: { topic: 'x' }, token: 't', env, fetchFn: fake() }) === 'need_topic', 'empty topic');
ok(await code({ body, token: 't', env, fetchFn: fake({ aiStatus: 500 }) }) === 'ai_failed', 'Claude error');
ok(await code({ body, token: 't', env, fetchFn: fake({ input: { refused: 'Not for children', questions: [] } }) }) === 'refused', 'refused topic');
{
  const f = fake();
  const out = await generate({ body, token: 't', env, fetchFn: f });
  ok(out.questions.length === 10 && out.title.zh === '栖息地', 'success: 10 questions with titles');
  ok(Math.abs(out.cost - costOf({ input_tokens: 1000, output_tokens: 5000 })) < 1e-4, 'cost reported');
  const ai = f.calls.find((c) => c.url.includes('anthropic'));
  const sent = JSON.parse(ai.init.body);
  ok(ai.init.headers['x-api-key'] === 'k' && sent.tool_choice.name === 'save_questions', 'Claude called with the key and the forced tool');
  ok(sent.messages[0].content.includes('Grade 4 habitats') && sent.messages[0].content.includes('grade 4'), 'topic and level in the prompt');
  const use = f.calls.find((c) => c.url.endsWith('/bb_ai_usage'));
  ok(use && JSON.parse(use.init.body).cost > 0 && use.init.headers.Authorization === 'Bearer t', 'usage recorded with the parent session');
}
{
  const bad = [Q(1), { ...Q(2), wrong: [{ en: 'x' }] }, { ...Q(3), wrong: [{ en: 'right 3' }, { en: 'y' }, { en: 'z' }] }, { q_en: '' }, null];
  const c = cleanQuestions(bad, 10);
  ok(c.length === 1, 'malformed questions and duplicate answers are dropped');
}
ok(readBody({ topic: 'a b', count: 99, lang: 'xx' }).count === 10 && readBody({ topic: 'ab', lang: 'xx' }).lang === 'both', 'body defaults');
ok(readBody({ topic: 'x'.repeat(500), text: 'y'.repeat(9000) }).text.length === 4000, 'long input is cut');
if (fails) { console.log(fails, 'failed'); process.exit(1); } else console.log('check_gen: all passed');
