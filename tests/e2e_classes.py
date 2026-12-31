"""Teacher classes (docs/classes.md): the teacher page /teach/ (email-code sign-in, make a class, see students, remove
one) against a faked Supabase, and the parent area's Teacher class box in the app (sign-in needed, find a code, see
what is shared, join, the summary is pushed after a practice check-in, leave) with window.bbRpc faked."""
import asyncio, os, json
from playwright.async_api import async_playwright
U = os.environ.get('BB_URL', 'http://localhost:5173/')

async def teacher(b):
    ctx = await b.new_context(viewport={'width': 1200, 'height': 900}); pg = await ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    st = {'classes': [], 'kids': {}, 'calls': []}
    today = await pg.evaluate("()=>0")
    async def h(route):
        url = route.request.url; body = json.loads(route.request.post_data or '{}'); st['calls'].append((url.split('/')[-1], body, route.request.headers.get('authorization')))
        J = lambda v: route.fulfill(status=200, content_type='application/json', body=json.dumps(v))
        if url.endswith('/auth/v1/otp'): return await J({})
        if url.endswith('/auth/v1/verify'):
            if body.get('token') != '123456': return await route.fulfill(status=400, content_type='application/json', body='{"msg":"bad"}')
            return await J({'access_token': 'tok', 'refresh_token': 'ref', 'expires_in': 3600, 'user': {'id': 'T1'}})
        fn = url.split('/rpc/')[-1]
        if fn == 'bb_class_list': return await J([{'code': c['code'], 'name': c['name'], 'created_at': '2026-12-31', 'kids': len(st['kids'].get(c['code'], []))} for c in st['classes']])
        if fn == 'bb_class_create':
            st['classes'].append({'code': 'ABC234', 'name': body['p_name']})
            d = await pg.evaluate("()=>{const d=new Date();const f=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};const e=new Date();e.setDate(e.getDate()+20);return [f(0),f(1),f(3),e.toISOString().slice(0,10)]}")
            st['kids']['ABC234'] = [{'uid': 'F1', 'kid': 'k1', 'name': '<b>Ellie</b>', 'joined_at': '2026-12-31', 'updated_at': '2026-12-31T10:00:00Z',
                'summary': {'v': 1, 'days': {d[0]: 45, d[1]: 50, d[2]: 30}, 'goal': 45, 'streak': 2, 'exam': {'date': d[3], 'rcm': 4},
                            'subj': {'theory': {'lv': 5, 'n': 6, 'acc': 87}, 'ear': {'lv': 5, 'n': 3, 'acc': 70}}, 'last': d[0]}}]
            return await J('ABC234')
        if fn == 'bb_class_view': return await J(st['kids'].get(body['p_code'], []))
        if fn == 'bb_class_remove':
            st['kids'][body['p_code']] = [k for k in st['kids'][body['p_code']] if not (k['uid'] == body['p_uid'] and k['kid'] == body['p_kid'])]; return await J(None)
        return await route.fulfill(status=404, body='{}')
    await ctx.route('**/cozyijdtyqnwmeogipys.supabase.co/**', h)
    await pg.goto(U + 'teach/'); await pg.wait_for_timeout(300)
    assert await pg.is_visible('#signin') and not await pg.is_visible('#list')
    await pg.fill('#email', 'nope'); await pg.click('#send'); assert 'valid' in await pg.inner_text('#sMsg')
    await pg.fill('#email', 'teacher@example.com'); await pg.click('#send'); await pg.wait_for_timeout(200)
    assert await pg.is_visible('#code')
    await pg.fill('#code', '000000'); await pg.click('#verify'); await pg.wait_for_timeout(200); assert 'did not work' in await pg.inner_text('#sMsg')
    await pg.fill('#code', '123456'); await pg.click('#verify'); await pg.wait_for_timeout(400)
    assert await pg.is_visible('#list') and 'No classes yet' in await pg.inner_text('#classes'); print('teacher signed in')
    assert await pg.evaluate("JSON.parse(localStorage.getItem('bb-teach-auth')).access_token") == 'tok' and await pg.evaluate("localStorage.getItem('bb-auth')") is None
    await pg.fill('#newName', 'Saturday students'); await pg.click('#create'); await pg.wait_for_timeout(500)
    assert await pg.inner_text('#vCode') == 'ABC234' and 'ABC234' in await pg.inner_text('#vInvite')
    row = await pg.inner_text('#rows tr'); print('row:', row.replace('\n', ' | ')[:200])
    assert '<b>Ellie</b>' in row, 'names are escaped'
    assert '125 min' in row and '3 days' in row and 'RCM 4' in row and '87%' in row and 'RCM 4 · (6)' in row
    assert all(c[2] == 'Bearer tok' for c in st['calls'] if 'rpc' in c[0] or c[0].startswith('bb_'))
    await pg.click('[data-lang="zh"]'); assert '班级码' in await pg.inner_text('#vInvite'); await pg.click('[data-lang="en"]')
    await pg.click('[data-rm="0"]'); assert 'again' in await pg.inner_text('[data-rm="0"]'); await pg.click('[data-rm="0"]'); await pg.wait_for_timeout(400)
    assert 'No students yet' in await pg.inner_text('#rows'); print('student removed')
    await pg.click('#toList'); await pg.wait_for_timeout(300); assert 'Saturday students' in await pg.inner_text('#classes')
    await pg.click('#out'); await pg.wait_for_timeout(200); assert await pg.is_visible('#signin')
    assert not errs, errs; await ctx.close()

async def family(b):
    pg = await b.new_page(viewport={'width': 820, 'height': 1100})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(U + '?bbtest'); await pg.wait_for_timeout(900)
    await pg.fill('#gName', 'Jasper'); await pg.click('[data-gg="4"]'); await pg.click('#gOk'); await pg.wait_for_timeout(300)
    await pg.click('.kid >> nth=0'); await pg.wait_for_timeout(300)
    await pg.evaluate("""()=>{window.__calls=[];window.__mine=[];window.bbRpc=async(fn,a)=>{window.__calls.push([fn,a]);
      if(fn==='bb_class_info'){if(a.p_code==='ABC234')return 'Ms Lee Saturday';throw new Error('no_class')}
      if(fn==='bb_class_join'){window.__mine=[{code:a.p_code,name:'Ms Lee Saturday',kid:a.p_kid}];return 'Ms Lee Saturday'}
      if(fn==='bb_class_mine')return window.__mine;
      if(fn==='bb_class_leave'){window.__mine=[];return null}
      if(fn==='bb_class_push')return window.__mine.length;return null}}""")
    async def open_settings():
        await pg.click('#navPar'); await pg.wait_for_timeout(200)
        if await pg.is_visible('#parPin'):
            await pg.fill('#parPin', '1234'); await pg.click('#parGo')
            if await pg.is_visible('#parPin'): await pg.fill('#parPin', '1234'); await pg.click('#parGo')
        await pg.wait_for_timeout(300); await pg.click('[data-ptab="settings"]'); await pg.wait_for_timeout(300)
    await open_settings()
    assert 'sign in to cloud save first' in (await pg.inner_text('#parSheet')).lower() and await pg.locator('#parClsCode').count() == 0
    await pg.click('#parClose'); await pg.wait_for_timeout(200)
    await pg.evaluate("window.bbSyncUI({user:{id:'F1',email:'mom@example.com'},busy:false,last:0,err:''})")
    await open_settings()
    await pg.fill('#parClsCode', 'abc'); await pg.click('#parClsFind'); await pg.wait_for_timeout(200); assert '6 letters' in await pg.inner_text('#parClsMsg')
    await pg.fill('#parClsCode', 'zzz999'); await pg.click('#parClsFind'); await pg.wait_for_timeout(300); assert 'No class has that code' in await pg.inner_text('#parClsMsg')
    await pg.fill('#parClsCode', 'abc234'); await pg.click('#parClsFind'); await pg.wait_for_timeout(300)
    ask = await pg.inner_text('#parClsAsk'); print('ask:', ask.replace('\n', ' | ')[:160])
    assert 'Ms Lee Saturday' in ask and 'not shared' in ask and 'Mistakes' in ask
    await pg.click('#parClsJoin'); await pg.wait_for_timeout(400)
    j = [c for c in await pg.evaluate('window.__calls') if c[0] == 'bb_class_join'][-1][1]
    assert j['p_code'] == 'ABC234' and j['p_name'] == 'Jasper' and j['p_summary']['v'] == 1 and 'subj' in j['p_summary'] and 'days' in j['p_summary']
    assert set(j['p_summary'].keys()) <= {'v', 'at', 'days', 'goal', 'streak', 'exam', 'subj', 'last'}, j['p_summary'].keys()
    txt = await pg.inner_text('#parSheet'); assert 'joined' in txt and 'Leave' in txt; print('joined')
    # practice check-in pushes the summary
    await pg.check('#parPiano'); await pg.wait_for_timeout(200); await pg.click('#parClose'); await pg.wait_for_timeout(300)
    for _ in range(4):
        if await pg.is_visible('#reveal'): await pg.click('#rvOk'); await pg.wait_for_timeout(300)
    n0 = len([c for c in await pg.evaluate('window.__calls') if c[0] == 'bb_class_push'])
    await pg.click('#prBtn'); await pg.wait_for_timeout(150); await pg.click('[data-prmin="60"]'); await pg.wait_for_timeout(1200)
    pushes = [c for c in await pg.evaluate('window.__calls') if c[0] == 'bb_class_push']
    assert len(pushes) > n0 and pushes[-1][1]['p_summary']['days'], pushes[-1:]; print('summary pushed:', json.dumps(pushes[-1][1]['p_summary'])[:120])
    for _ in range(4):
        if await pg.is_visible('#reveal'): await pg.click('#rvOk'); await pg.wait_for_timeout(300)
    await open_settings()
    await pg.click('[data-clsleave="ABC234"]'); assert 'again' in await pg.inner_text('[data-clsleave="ABC234"]')
    await pg.click('[data-clsleave="ABC234"]'); await pg.wait_for_timeout(400)
    assert 'Left the class' in await pg.inner_text('#parClsMsg') and await pg.locator('[data-clsleave]').count() == 0; print('left')
    assert not errs, errs

async def main():
    async with async_playwright() as p:
        exe = os.environ.get('CHROME_PATH')
        b = await p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox'])
        await teacher(b); await family(b)
        print('errors []'); await b.close()

asyncio.run(main())
