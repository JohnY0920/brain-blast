"""Family membership in the parent area (docs/membership.md), with Supabase and the /api routes faked:
signed out hint, plans for a family without membership, Checkout redirect (plan + session token sent), the note after
coming back from Stripe, trial/active/past-due/cancelling lines, the customer portal, an error from the server, and the
"See membership" button under the AI topics not-a-member message."""
import asyncio,os,json
from playwright.async_api import async_playwright
from e2e_account import FAKE,add_player
U=os.environ.get('BB_URL','http://localhost:5173/')
FAKE3=FAKE.replace("async signOut(){","async getSession(){return{data:{session:user?{user,access_token:'tok_'+user.id}:null}}},\n  async signOut(){").replace(
 " channel(){"," async rpc(n){if(n==='bb_my_ref_code')return{data:[{code:'MYC0DE7'.replace('0','Q'),joined:2}],error:null};if(n==='bb_my_membership'){const m=JSON.parse(localStorage.getItem('__mem')||'null');return{data:m?[m]:[],error:null}}return{data:null,error:{message:'no'}}},\n channel(){")
assert 'getSession' in FAKE3 and 'bb_my_membership' in FAKE3
async def parent(pg,first=False):
    await pg.click('#setBtn');await pg.wait_for_timeout(200);await pg.click('#parentBtn');await pg.wait_for_timeout(200)
    await pg.fill('#parPin','1234');await pg.click('#parGo')
    if first:await pg.fill('#parPin','1234');await pg.click('#parGo')
    await pg.wait_for_timeout(300)
    if await pg.locator('[data-ptab="member"]').count():await pg.click('[data-ptab="member"]')
    await pg.wait_for_function("()=>{const b=document.getElementById('parMemBox');return b&&!/Checking membership/.test(b.textContent)}",timeout=15000)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844});await ctx.add_init_script(FAKE3);pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        calls=[];mode={'co':'ok'}
        async def api(route):
            r=route.request;calls.append({'url':r.url,'auth':r.headers.get('authorization'),'body':json.loads(r.post_data or '{}')})
            if 'checkout' in r.url and mode['co']=='down':return await route.fulfill(status=503,content_type='application/json',body='{"error":"not_configured"}')
            if 'gen' in r.url:return await route.fulfill(status=403,content_type='application/json',body='{"error":"not_member"}')
            url='https://checkout.stripe.com/c/pay/cs_test_1' if 'checkout' in r.url else 'https://billing.stripe.com/p/session/test_1'
            await route.fulfill(status=200,content_type='application/json',body=json.dumps({'url':url}))
        await ctx.route('**/api/checkout',api);await ctx.route('**/api/portal',api);await ctx.route('**/api/gen',api)
        await ctx.route('https://checkout.stripe.com/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<h1>Stripe Checkout (fake)</h1>'))
        await ctx.route('https://billing.stripe.com/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<h1>Stripe portal (fake)</h1>'))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await add_player(pg,'Ava')
        await parent(pg,first=True)
        t=await pg.inner_text('#parMemBox');print('signed out:',t[:70]);assert 'Sign in to cloud save' in t
        assert await pg.locator('[data-ptab="member"]').count()==1
        await pg.evaluate("async()=>{await syncVerify('mom@x.com','1')}");await pg.wait_for_timeout(800)
        await pg.goto(U+'?bbtest&ref=ab3cdef&src=XHS');await pg.wait_for_timeout(900)
        assert await pg.evaluate("localStorage.bb_ref")=='AB3CDEF' and await pg.evaluate("localStorage.bb_src")=='xhs';print('invite code and source kept')
        await parent(pg)
        try:await pg.wait_for_selector('.memplan',timeout=15000)
        except Exception:print('BOX:',await pg.inner_text('#parMemBox'),await pg.evaluate("async()=>JSON.stringify({u:localStorage.__fakeuser,a:localStorage['bb-auth'],t:await window.bbAuthToken(),acct:document.getElementById('acct')&&document.getElementById('acct').textContent.slice(0,80)})"));raise
        assert await pg.locator('.memplan').count()==2;t=await pg.inner_text('#parMemBox');print('no membership:',t.replace('\n',' ')[:140]);assert 'Cancel any time' in t and 'trial' not in t.lower() and 'CA$49' in t
        await pg.wait_for_selector('#invLink',timeout=10000);t=await pg.inner_text('#parInvite');print('invite:',t.replace('\n',' ')[:200])
        assert 'https://brainblast.online/?ref=MYCQDE7' in t and '2 invited families have joined' in t and 'came through another family' in t
        await ctx.grant_permissions(['clipboard-read','clipboard-write']);await pg.click('#invCopy');await pg.wait_for_timeout(200);assert 'copied' in (await pg.inner_text('#parInvite')).lower();print('invite link copied')
        # server not configured
        mode['co']='down';await pg.click('[data-plan="monthly"]');await pg.wait_for_timeout(500)
        m=await pg.inner_text('#memMsg');print('error:',m);assert 'not switched on' in m
        # checkout redirect
        mode['co']='ok'
        async with pg.expect_navigation():await pg.click('[data-plan="yearly"]')
        c=[x for x in calls if 'checkout' in x['url']][-1];print('checkout call:',c['body'],c['auth'])
        assert c['body']['plan']=='yearly' and len(c['body']['rid'])>=8 and c['auth']=='Bearer tok_u_mom@x.com' and c['body'].get('ref')=='AB3CDEF'
        assert 'checkout.stripe.com' in pg.url;print('went to Stripe Checkout')
        # back from Stripe, membership now trialing
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(500)
        await pg.evaluate("localStorage.setItem('__mem',JSON.stringify({status:'trialing',interval:'year',trial_end:'2027-01-10T00:00:00Z',current_period_end:'2027-01-10T00:00:00Z',customer:'cus_1',subscription:'sub_1'}))")
        await pg.goto(U+'?bbtest&member=success');await pg.wait_for_timeout(900)
        n=await pg.inner_text('#memNote');print('note:',n);assert 'Welcome' in n and 'member=' not in pg.url
        await parent(pg);await pg.wait_for_selector('#memPortal',timeout=15000);t=await pg.inner_text('#parMemBox');print('trialing:',t.replace('\n',' ')[:110]);assert 'Free trial until' in t and 'yearly' in t.lower()
        async with pg.expect_navigation():await pg.click('#memPortal')
        assert 'billing.stripe.com' in pg.url and [x for x in calls if 'portal' in x['url']];print('went to the customer portal')
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await parent(pg);await pg.wait_for_selector('#memCancel',timeout=15000)
        async with pg.expect_navigation():await pg.click('#memCancel')
        assert 'billing.stripe.com' in pg.url and any('cancel' in str(x.get('body','')) for x in calls if 'portal' in x['url']);print('cancel button asks for the cancel step')
        # other states
        for st,want in [({'status':'active','interval':'month','current_period_end':'2027-02-01T00:00:00Z'},'Renews on'),({'status':'active','interval':'month','cancel_at_period_end':True,'current_period_end':'2027-02-01T00:00:00Z'},'then it ends'),({'status':'past_due','interval':'month'},'did not go through'),({'status':'canceled','subscription':'sub_1'},'save 32%')]:
            await pg.goto(U+'?bbtest');await pg.wait_for_timeout(300);await pg.evaluate(f"localStorage.setItem('__mem',JSON.stringify({json.dumps(st)}))");await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await parent(pg)
            try:await pg.wait_for_function("w=>document.getElementById('parMemBox').textContent.includes(w)",arg=want,timeout=15000)
            except Exception:print('BOX2:',st,await pg.inner_text('#parMemBox'),await pg.evaluate("async()=>JSON.stringify({m:localStorage.__mem,u:!!localStorage.__fakeuser,r:await window.bbMembership().catch(e=>'E'+e)})"));raise
            t=await pg.inner_text('#parMemBox');print(st['status'],'->',t.replace('\n',' ')[:90]);assert want in t
        t=await pg.inner_text('#parMemBox');assert 'trial' not in t.lower();print('returning family: plans, no trial')
        # AI topics: not a member points to membership
        await pg.click('[data-ptab="ai"]');await pg.fill('#aiTopic','fractions');await pg.click('#aiGo');await pg.wait_for_timeout(500)
        assert await pg.locator('#aiJoin').count()==1;await pg.click('#aiJoin');await pg.wait_for_selector('#parMemBox');print('AI not-a-member links to membership')
        await pg.goto(U+'?bbtest&member=cancel');await pg.wait_for_timeout(900);assert 'nothing was charged' in await pg.inner_text('#memNote')
        await pg.evaluate("localStorage.setItem('__mem',JSON.stringify({status:'trialing',interval:'year',trial_end:'2027-01-10T00:00:00Z'}))");await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await parent(pg)
        await pg.evaluate("document.getElementById('parMem').scrollIntoView()");await pg.screenshot(path='/tmp/membership.png')
        print('errors',errs);assert not errs
        await b.close()
asyncio.run(main())
