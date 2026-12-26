"""Landing page (English first, 中文 switch): shown to new visitors on the live site (here forced with ?bblanding), never with players or on
local copies without the flag. Checks both languages, the language switch, "Start free" opening Add a player,
the share button fallback (copies the link) and that a returning family skips it."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},locale='en-US');pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.wait_for_timeout(900)
        assert not await pg.is_visible('#landing');print('local copy without the flag: no landing')
        await pg.goto(U+'?bblanding');await pg.wait_for_timeout(900)
        assert await pg.is_visible('#landing') and not await pg.is_visible('#guestSheet')
        h=await pg.inner_text('#landing h1');print('hero:',h);assert 'built into one game' in h
        assert await pg.locator('.lx-subj > div').count()==14
        q0=await pg.inner_text('#lxDemoQ');await pg.click('[data-lxo="1"]');await pg.wait_for_timeout(200)
        fb=await pg.inner_text('#lxDemoFb');print('demo:',q0,'->',fb);assert 'Right' in fb
        await pg.wait_for_timeout(1900);assert await pg.inner_text('#lxDemoQ')!=q0;print('demo moves to the next question')
        for img in ['battle','kart','map']:
            ok=await pg.evaluate(f"fetch('/landing/{img}.webp').then(r=>r.ok)");assert ok,img
        assert await pg.evaluate("fetch('/landing/og.jpg').then(r=>r.ok)")
        await pg.click('[data-ldlang="zh"]');await pg.wait_for_timeout(150)
        hz=await pg.inner_text('#landing h1');print('zh hero:',hz);assert '做进一款游戏里' in hz
        assert await pg.evaluate("JSON.parse(localStorage.mq_lang)")=="zh"
        await pg.click('[data-ldlang="en"]')
        await ctx.grant_permissions(['clipboard-read','clipboard-write'])
        await pg.evaluate("()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true})}")
        await pg.click('[data-ldshare]');await pg.wait_for_timeout(200)
        print('share:',await pg.inner_text('[data-ldshare]'));assert 'copied' in await pg.inner_text('[data-ldshare]')
        await pg.click('[data-ldsignin]');await pg.wait_for_timeout(400)
        assert not await pg.is_visible('#landing') and await pg.is_visible('#acct');print('sign-in link opens the cloud save box')
        await pg.goto(U+'?bblanding');await pg.wait_for_timeout(800)
        await pg.click('.lx-hero [data-ldgo]');await pg.wait_for_timeout(400)
        assert not await pg.is_visible('#landing') and await pg.is_visible('#guestSheet');print('start free opens Add a player')
        await pg.fill('#gName','Zoe');await pg.click('[data-gg="2"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
        await pg.goto(U+'?bblanding');await pg.wait_for_timeout(900)
        assert not await pg.is_visible('#landing');print('returning family goes straight to the game')
        # Chinese browser, first visit: still English first (the switch is in the top bar)
        ctx2=await b.new_context(viewport={'width':390,'height':844},locale='zh-CN');pg2=await ctx2.new_page();pg2.on('pageerror',lambda e:errs.append(str(e)))
        await pg2.goto(U+'?bblanding');await pg2.wait_for_timeout(900);hz=await pg2.inner_text('#landing h1');print('zh browser:',hz);assert 'built into one game' in hz
        await pg2.screenshot(path='/tmp/landing_zh.png')
        print('errors',errs);assert not errs
        await b.close()
asyncio.run(main())
