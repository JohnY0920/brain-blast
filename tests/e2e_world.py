"""World boss: open the screen offline, attack once, then fake a server total that beats the boss and claim the chest. Run against a local server (BB_URL)."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
ANS='()=>{const S=window.__bb.S;return S.qs[S.i].ans}'
async def play(pg):
    for r in range(200):
        if await pg.is_visible('#vBattle'):return r
        if await pg.is_visible('#reveal'): await pg.click('#rvOk');continue
        if await pg.is_visible('#fb.on'):
            await pg.wait_for_timeout(200)
            try: await pg.click('#nextBtn',timeout=3000)
            except Exception: pass
            continue
        if await pg.is_visible('#choices.on'):
            i=await pg.evaluate(ANS);await pg.click(f'#choices [data-i="{i}"]')
        elif await pg.is_visible('#pad.on'):
            for ch in str(await pg.evaluate(ANS)): await pg.click(f'#pad [data-k="{ch}"]')
            await pg.click('#pad [data-k="ok"]')
        await pg.wait_for_timeout(250)
    return -1
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="2"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.click('[data-s=spell]');await pg.click('#worldBtn');await pg.wait_for_timeout(2500)
        await pg.screenshot(path='tests/out_world.png')
        print('screen:',(await pg.inner_text('#wbBody')).replace('\n',' | ')[:300])
        await pg.click('#wbGo');await pg.wait_for_timeout(600)
        print('boss',await pg.text_content('#dBossName'),'| hp text',await pg.text_content('#dBossHpT'),'| rounds',await pg.text_content('#dRound'))
        r=await play(pg);await pg.wait_for_timeout(1200)
        print('attack loops',r,'|',await pg.text_content('#bRes h2'))
        await pg.screenshot(path='tests/out_world_result.png')
        print('pending',await pg.evaluate("()=>localStorage.getItem('bb_wb_pending')"),'| mq_wb',await pg.evaluate("()=>localStorage.getItem('mq_wb')"))
        # the server says everyone beat the boss
        await pg.evaluate("()=>{window.__wbFake=async w=>({dmg:30000,players:12})}")
        for _ in range(3):
            if await pg.is_visible('#reveal'): await pg.click('#rvOk');await pg.wait_for_timeout(400)
        await pg.click('[data-wbworld]');await pg.wait_for_timeout(800)
        for _ in range(4):
            await pg.wait_for_timeout(700)
            if await pg.is_visible('#reveal'): await pg.click('#rvOk')
        print('claim visible',await pg.is_visible('#wbClaim'))
        coins0=await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);return Object.values(a).map(x=>x.coins)}")
        await pg.click('#wbClaim');await pg.wait_for_timeout(500)
        coins1=await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);return Object.values(a).map(x=>x.coins)}")
        print('coins',coins0,'->',coins1,'| claim still there',await pg.is_visible('#wbClaim'))
        await pg.screenshot(path='tests/out_world_done.png')
        # leaving an attack in the middle (top nav) still counts the damage so far
        await pg.evaluate("()=>{window.__wbFake=async w=>({dmg:100,players:2})}");await pg.click('#wbBack');await pg.click('#worldBtn');await pg.wait_for_timeout(800)
        await pg.click('#wbGo');await pg.wait_for_timeout(600)
        for _ in range(3):
            if await pg.is_visible('#choices.on'):
                i=await pg.evaluate(ANS);await pg.click(f'#choices [data-i="{i}"]')
            elif await pg.is_visible('#pad.on'):
                for ch in str(await pg.evaluate(ANS)): await pg.click(f'#pad [data-k="{ch}"]')
                await pg.click('#pad [data-k="ok"]')
            await pg.wait_for_timeout(4500)
            if await pg.is_visible('#fb.on'): await pg.click('#nextBtn');await pg.wait_for_timeout(400)
        live=await pg.evaluate("()=>localStorage.getItem('bb_wb_live')")
        before=await pg.evaluate("()=>JSON.parse(localStorage.mq_wb)")
        await pg.click('#navHist');await pg.wait_for_timeout(500)
        after=await pg.evaluate("()=>JSON.parse(localStorage.mq_wb)")
        print('live during attack',live,'| before',before,'| after leaving',after,'| live now',await pg.evaluate("()=>localStorage.getItem('bb_wb_live')"))
        print('errors',errs);await b.close()
asyncio.run(main())
