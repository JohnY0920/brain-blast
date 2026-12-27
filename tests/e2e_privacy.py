"""Privacy & data: the privacy notice page (both languages, linked from sign-in and the parent area) and
"Delete all data" in the parent area (behind the PIN, two steps). Against the fake Supabase client from e2e_account.py:
- not signed in: wipes this device only;
- signed in: calls bb_delete_me(), which removes the account and its saved progress, then wipes the device;
- signed in but bb_delete_me() missing: deletes the saved progress row instead and says the email is still there;
- cloud unreachable: nothing is deleted on the device either.
Also checks the service worker does not cache the privacy page as the app page."""
import asyncio,os
from playwright.async_api import async_playwright
from e2e_account import FAKE,add_player
U=os.environ.get('BB_URL','http://localhost:5173/')
RPC=r"""async rpc(n){const m=localStorage.getItem('__rpcmode')||'ok';localStorage.setItem('__rpc',n);if(m==='missing')return{error:{message:'function not found'}};if(m==='down')throw new Error('offline');
   const d=JSON.parse(localStorage.getItem('__fakecloud')||'{}');delete d[user.id];localStorage.setItem('__fakecloud',JSON.stringify(d));localStorage.setItem('__gone',user.id);return{error:null}},
 from(){let uid=null;const q={select(){return q},delete(){q.del=1;return q},eq(k,v){uid=v;if(q.del){if(localStorage.getItem('__rpcmode')==='down')return Promise.reject(new Error('offline'));const d=JSON.parse(localStorage.getItem('__fakecloud')||'{}');delete d[uid];localStorage.setItem('__fakecloud',JSON.stringify(d));return Promise.resolve({error:null})}return q},"""
FAKE3=FAKE.replace(" from(){let uid=null;const q={select(){return q},eq(k,v){uid=v;return q},",RPC)
assert FAKE3!=FAKE
async def parent(pg,first=False):
    await pg.click('#setBtn');await pg.wait_for_timeout(200);await pg.click('#parentBtn');await pg.wait_for_timeout(200)
    await pg.fill('#parPin','1234');await pg.click('#parGo')
    if first:await pg.fill('#parPin','1234');await pg.click('#parGo')
    await pg.wait_for_timeout(300)
    await pg.click('[data-ptab="settings"]');await pg.wait_for_timeout(150)
async def delete_all(pg):
    await pg.click('#parDel');await pg.wait_for_timeout(150)
    text=await pg.inner_text('#parDelBox')
    async with pg.expect_navigation():await pg.click('#parDelYes')
    await pg.wait_for_timeout(900);return text
async def bb_keys(pg):return await pg.evaluate("()=>Object.keys(localStorage).filter(k=>/^(mq_|bb_|bb-)/.test(k))")
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844});await ctx.add_init_script(FAKE3);pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        # privacy page
        await pg.goto(U+'privacy.html');t=await pg.inner_text('body');print('privacy page:',t[:60].replace('\n',' '))
        assert 'Privacy notice' in t and '隐私说明' in t and 'Delete all data' in t and '删除全部数据' in t
        await pg.goto(U);await pg.wait_for_timeout(900);await add_player(pg,'Ava')
        await pg.click('#cloudHint');await pg.wait_for_timeout(300)
        assert await pg.locator('#acct a[href="/privacy.html"]').count()==1;print('sign-in step links the privacy notice')
        await pg.click('#setClose') if await pg.locator('#setClose').count() else await pg.keyboard.press('Escape')
        await pg.goto(U);await pg.wait_for_timeout(800)
        # 1. not signed in: device only
        await parent(pg,first=True)
        assert await pg.locator('#parBody a[href="/privacy.html"]').count()==1 and await pg.locator('#parDelBox').count()==1
        await pg.click('#parDel');await pg.click('#parDelNo');assert await pg.locator('#parDelYes').count()==0;print('cancel works')
        text=await delete_all(pg);print('device-only confirm:',text.replace('\n',' ')[:90]);assert 'this device' in text and 'cloud account' not in text
        note=await pg.inner_text('#delNote');print('after:',note);assert 'Everything on this device' in note
        left=await bb_keys(pg);print('keys after reload (new random ids are made on start):',left);assert not any(k in left for k in ('mq_settings','mq_inv','mq_parent','mq_rounds','bb_owner','bb-auth'))
        assert await pg.is_visible('#gName');print('setup screen again')
        # 2. signed in: account deleted with bb_delete_me
        await add_player(pg,'Ben');await pg.evaluate("async()=>{await syncVerify('mom@x.com','123456')}");await pg.wait_for_timeout(800)
        assert 'u_mom@x.com' in await pg.evaluate("()=>localStorage.__fakecloud");print('cloud copy saved')
        await parent(pg,first=True)
        text=await delete_all(pg);print('signed-in confirm:',text.replace('\n',' ')[:110]);assert 'cloud account' in text and 'mo' in text
        st=await pg.evaluate("()=>({rpc:localStorage.__rpc,gone:localStorage.__gone,cloud:localStorage.__fakecloud,user:localStorage.__fakeuser})")
        print('cloud after:',st);assert st['rpc']=='bb_delete_me' and st['gone']=='u_mom@x.com' and 'u_mom@x.com' not in st['cloud'] and st['user'] in (None,'null')
        note=await pg.inner_text('#delNote');print('after:',note);assert 'cloud account' in note
        # 3. function not installed: progress row deleted, says the email stays
        await pg.evaluate("()=>localStorage.setItem('__rpcmode','missing')")
        await add_player(pg,'Cat');await pg.evaluate("async()=>{await syncVerify('dad@x.com','1')}");await pg.wait_for_timeout(800)
        await parent(pg,first=True);await delete_all(pg)
        cloud=await pg.evaluate("()=>localStorage.__fakecloud");note=await pg.inner_text('#delNote');print('no function: cloud',cloud,'|',note[:80])
        assert 'u_dad@x.com' not in cloud and 'sign-in email' in note
        # 4. cloud down: nothing deleted anywhere
        await pg.evaluate("()=>localStorage.setItem('__rpcmode','down')")
        await add_player(pg,'Dan');await pg.evaluate("async()=>{await syncVerify('gran@x.com','1')}");await pg.wait_for_timeout(800)
        await parent(pg,first=True);await pg.click('#parDel');await pg.click('#parDelYes');await pg.wait_for_timeout(600)
        msg=await pg.inner_text('#parDelBox');players=await pg.evaluate("()=>(JSON.parse(localStorage.mq_settings||'{}').guests||[]).map(g=>g.name)")
        print('offline:',msg.replace('\n',' ')[:80],'| players kept',players);assert "Couldn't reach" in msg and 'Dan' in players
        await pg.screenshot(path='/tmp/privacy_parent.png')
        print('errors',errs);assert not errs
        await b.close()
asyncio.run(main())
