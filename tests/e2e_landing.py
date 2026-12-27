"""Home page (public/home, docs/landing.md): English first with a 中文 switch, the question card, the request ticket
form (Supabase RPC bb_submit_request, faked here), links back into the app (/?start=1 opens Add a player,
/?signin=1 opens the cloud save box) and the redirect of new visitors from / to /home/ (forced locally with
?bblanding; never with players or without the flag)."""
import asyncio,os,json
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},locale='zh-CN');pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        sent=[]
        async def rpc(route):
            body=json.loads(route.request.post_data or '{}');body['_auth']=route.request.headers.get('authorization');sent.append(body)
            if body.get('p_subject')=='EXPIRED' and body['_auth']:await route.fulfill(status=401,body='{}')
            elif body.get('p_subject')=='NOTMEMBER':await route.fulfill(status=400,content_type='application/json',body='{"code":"P0001","message":"members_only"}')
            elif body.get('p_subject')=='FAIL':await route.fulfill(status=500,body='{}')
            else:await route.fulfill(status=200,content_type='application/json',body='42')
        await ctx.route('**/rest/v1/rpc/bb_submit_request',rpc)
        # redirect
        await pg.goto(U);await pg.wait_for_timeout(900);assert '/home/' not in pg.url and await pg.is_visible('#guestSheet');print('local copy: no redirect, Add a player opens')
        await pg.goto(U+'?bblanding');await pg.wait_for_url('**/home/**');await pg.wait_for_timeout(500);print('new visitor goes to',pg.url)
        h=await pg.inner_text('h1');print('hero:',h);assert 'Every subject' in h  # English first even in a Chinese browser
        assert await pg.locator('.subj > div').count()==14
        for img in ['battle','map','q_math','q_zh','q_theory','q_sci','q_geo','q_fr','q_report']:assert await pg.evaluate(f"fetch('/landing/{img}.webp').then(r=>r.ok)")
        # question card
        q0=await pg.inner_text('#dQ');await pg.click('#dOpts [data-o="1"]');fb=await pg.inner_text('#dFb');print('card:',q0,'->',fb[:50]);assert fb.startswith('Right')
        await pg.click('#dNext');assert await pg.inner_text('#dQ')!=q0
        await pg.click('#dOpts [data-o="0"]');fb=await pg.inner_text('#dFb');print('wrong:',fb[:50]);assert fb.startswith('Not quite')
        # language
        await pg.click('[data-lang="zh"]');hz=await pg.inner_text('h1');print('zh:',hz);assert '全包' in hz
        assert await pg.evaluate("JSON.parse(localStorage.mq_lang)")=='zh'
        await pg.click('[data-lang="en"]')
        # request ticket
        await pg.click('#rSend');print('empty:',await pg.inner_text('#rMsg'));assert 'subject' in await pg.inner_text('#rMsg')
        await pg.fill('#rSubj','RCM Level 9 theory');await pg.fill('#rEmail','not-an-email');await pg.click('#rSend');assert 'email' in (await pg.inner_text('#rMsg')).lower()
        # signed out: requesting a subject is for members, nothing is sent
        await pg.fill('#rEmail','mom@example.com');await pg.fill('#rGrade','Level 9');await pg.fill('#rDetails','Harmony and analysis');n0=len(sent);await pg.click('#rSend');await pg.wait_for_timeout(300)
        msg=await pg.inner_text('#rMsg');print('signed out:',msg);assert 'membership feature' in msg and len(sent)==n0 and await pg.locator('#rMsg a[href="/?signin=1"]').count()==1
        # signed in on this device: the session token goes along; the server decides membership
        await pg.evaluate("localStorage.setItem('bb-auth',JSON.stringify({access_token:'tok_abc',expires_at:Math.floor(Date.now()/1000)+3600}))")
        await pg.click('#rSend');await pg.wait_for_timeout(400)
        msg=await pg.inner_text('#rMsg');print('sent:',msg,'| body',sent[-1]);assert '#42' in msg and sent[-1]['p_subject']=='RCM Level 9 theory' and sent[-1]['p_src']=='home' and sent[-1]['p_email']=='mom@example.com' and sent[-1]['_auth']=='Bearer tok_abc'
        assert await pg.input_value('#rSubj')==''
        await pg.fill('#rSubj','NOTMEMBER');await pg.click('#rSend');await pg.wait_for_timeout(400);assert 'membership feature' in await pg.inner_text('#rMsg');print('signed in, not a member: told to join')
        await pg.fill('#rSubj','EXPIRED');await pg.click('#rSend');await pg.wait_for_timeout(400);assert 'membership feature' in await pg.inner_text('#rMsg');print('expired session: asked to sign in')
        await pg.fill('#rSubj','FAIL');await pg.click('#rSend');await pg.wait_for_timeout(400);print('fail:',await pg.inner_text('#rMsg'));assert "Couldn't send" in await pg.inner_text('#rMsg')
        await pg.evaluate("localStorage.removeItem('bb-auth')")
        assert await pg.locator('#membership .mtier').count()==2;print('membership section on the page')
        await pg.screenshot(path='/tmp/home_mobile.png',full_page=True)
        # share falls back to copying the link
        await ctx.grant_permissions(['clipboard-read','clipboard-write']);await pg.evaluate("()=>Object.defineProperty(navigator,'share',{value:undefined,configurable:true})")
        await pg.click('#share');await pg.wait_for_timeout(200);assert 'copied' in await pg.inner_text('#share')
        # sign in link
        await pg.click('.hero a[href="/?signin=1"]');await pg.wait_for_timeout(1200);assert await pg.is_visible('#acct') and 'signin' not in pg.url;print('sign in opens the cloud save box')
        # start free
        await pg.goto(U+'home/?bblanding');await pg.wait_for_timeout(500);await pg.click('.hero a[href="/?start=1"]');await pg.wait_for_timeout(1000)
        assert await pg.is_visible('#guestSheet') and 'start' not in pg.url;print('start free opens Add a player')
        await pg.fill('#gName','Zoe');await pg.click('[data-gg="2"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
        await pg.goto(U+'?bblanding');await pg.wait_for_timeout(900);assert '/home/' not in pg.url;print('returning family stays in the game')
        # parent area link, and the form knows it came from there
        await pg.evaluate("localStorage.setItem('bb-auth',JSON.stringify({access_token:'tok_abc',expires_at:Math.floor(Date.now()/1000)+3600}))");await pg.goto(U+'home/?from=parent');await pg.wait_for_timeout(400);await pg.fill('#rSubj','Cursive');await pg.click('#rSend');await pg.wait_for_timeout(300);assert sent[-1]['p_src']=='parent'
        # desktop look
        pd=await (await b.new_context(viewport={'width':1280,'height':800})).new_page();await pd.goto(U+'home/');await pd.wait_for_timeout(700);await pd.screenshot(path='/tmp/home_desktop.png',full_page=True)
        # subject pages
        for slug in ['','rcm-music-theory/','math-practice/','chinese-characters/','french-for-kids/']:
            await pg.goto(U+'learn/'+slug);h=await pg.inner_text('h1');assert h and await pg.locator('link[rel=canonical]').count()==1
            if slug:assert await pg.locator(f'a.btn[href="/?start=1&src=seo-{slug[:-1]}"]').count()==2
        await pg.goto(U+'learn/rcm-music-theory/?src=teacher&ref=ab3cdef');h=await pg.get_attribute('a.btn','href');assert 'src=teacher' in h and 'ref=AB3CDEF' in h,h
        pi=await (await b.new_context()).new_page();await pi.goto(U+'home/');await pi.wait_for_timeout(300);assert not await pi.is_visible('#invBar')
        await pi.goto(U+'home/?ref=AB3CDEFG');await pi.wait_for_timeout(300);assert await pi.is_visible('#invBar');print('invite bar shows for invited visitors')
        print('subject pages ok');r=await pg.goto(U+'sitemap.xml');assert r.ok and 'learn/rcm-music-theory/' in await r.text()
        print('errors',errs);assert not errs
        await b.close()
asyncio.run(main())
