"""Buddy book (dex) and first-steps tour with Professor Hoot: a new player sees the card, Practice glows, then the quests bar, then the shop,
then the "all set" card; Skip ends it; players who already played never see it. Run against BB_URL."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
ANS='()=>{const S=window.__bb.S;return S.qs[S.i].ans}'
async def play10(pg):
    for r in range(80):
        if await pg.is_visible('#vDone'):return r
        if await pg.is_visible('#reveal'): await pg.click('#rvOk');continue
        if await pg.is_visible('#fb.on'):
            await pg.wait_for_timeout(150)
            try: await pg.click('#nextBtn',timeout=3000)
            except Exception: pass
            continue
        if await pg.is_visible('#choices.on'):
            i=await pg.evaluate(ANS);await pg.click(f'#choices [data-i="{i}"]')
        elif await pg.is_visible('#pad.on'):
            for ch in str(await pg.evaluate(ANS)): await pg.click(f'#pad [data-k="{ch}"]',force=True)
            await pg.click('#pad [data-k="ok"]',force=True)
        await pg.wait_for_timeout(200)
    return -1
async def shut(pg):
    for _ in range(6):
        if await pg.is_visible('#reveal'): await pg.click('#rvOk');await pg.wait_for_timeout(250)
        else: break
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(500)
        t=await pg.inner_text('#tutCard');print('step 0:',t.replace('\n',' '));assert 'Practice' in t and await pg.locator('#startBtn.tutpulse').count()==1
        await pg.screenshot(path='/tmp/tour0.png')
        await pg.click('#startBtn');await pg.wait_for_timeout(500);r=await play10(pg);await pg.wait_for_timeout(500);print('played',r,await pg.evaluate("()=>localStorage.getItem('mq_rounds')"))
        await pg.click('#homeBtn');await pg.wait_for_timeout(600)
        await shut(pg)
        t=await pg.inner_text('#tutCard');print('step 1:',t.replace('\n',' '));assert 'Quests' in t and await pg.locator('#qToggle.tutpulse').count()==1
        await pg.click('#qToggle');await pg.wait_for_timeout(300)
        t=await pg.inner_text('#tutCard');print('step 2:',t.replace('\n',' '));assert 'Shop' in t and await pg.locator('#shopBtn.tutpulse').count()==1
        await pg.evaluate("()=>document.querySelector('#shopBtn').click()");await pg.wait_for_timeout(300);await pg.evaluate("()=>document.querySelector('#bagOk').click()");await pg.wait_for_timeout(300)
        t=await pg.inner_text('#tutCard');print('step 3:',t.replace('\n',' '));assert 'all set' in t
        await pg.screenshot(path='/tmp/tour3.png')
        await shut(pg);await pg.click('#tutOk');await pg.wait_for_timeout(300);print('after ok',await pg.evaluate("()=>[document.querySelector('#tutCard').hidden,document.querySelector('#tutCard').innerText.slice(0,40),localStorage.getItem('mq_inv').slice(0,200)]"));assert await pg.is_hidden('#tutCard')
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);assert await pg.is_hidden('#tutCard')
        # buddy book: all buddies listed, found ones open the buddy card, filters work
        await shut(pg);await pg.click('#dexBtn');await pg.wait_for_timeout(300)
        allc=await pg.locator('.dexc').count();off=await pg.locator('.dexc.off').count();bar=await pg.inner_text('.dexbar');print('dex:',allc,'cards,',off,'locked |',bar)
        assert allc>=40 and 0<off<allc
        await pg.screenshot(path='/tmp/dex.png')
        await pg.click('[data-dexf="got"]');await pg.wait_for_timeout(200);got=await pg.locator('.dexc').count();assert got==allc-off and await pg.locator('.dexc.off').count()==0
        await pg.click('[data-dex]');await pg.wait_for_timeout(300);assert await pg.is_hidden('#dexSheet')
        await shut(pg)
        # a player who already played before the tour existed (no tut field) never sees it
        await pg.evaluate("()=>{const a=JSON.parse(localStorage.getItem('mq_inv'));for(const k in a)delete a[k].tut;localStorage.setItem('mq_inv',JSON.stringify(a))}")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);assert await pg.is_hidden('#tutCard');print('old player: no tour')
        # Chinese and Skip for a brand-new player
        await pg.evaluate("()=>{localStorage.clear();localStorage.setItem('mq_lang',JSON.stringify('zh'))}");await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        await pg.fill('#gName','Bo');await pg.click('[data-gg="3"]');await pg.click('[data-sx="boy"]');await pg.click('#gOk');await pg.wait_for_timeout(500)
        t=await pg.inner_text('#tutCard');print('zh:',t.replace('\n',' '));assert '猫头鹰教授' in t
        await pg.click('#tutSkip');await pg.wait_for_timeout(200);assert await pg.is_hidden('#tutCard')
        print('errors',errs);await b.close()
asyncio.run(main())
