"""Plays adventure stops: a fight, a puzzle gate, a chest, the shop and the region boss. Run against a local server (BB_URL)."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
ANS='()=>{const S=window.__bb.S;return S.qs[S.i].ans}'
async def play(pg,shot=None):
    for r in range(120):
        if await pg.is_visible('#vBattle'):return r
        if await pg.is_visible('#reveal'): await pg.click('#rvOk');continue
        if await pg.is_visible('#fb.on'):
            await pg.wait_for_timeout(200)
            try: await pg.click('#nextBtn',timeout=3000)
            except Exception: pass
            await pg.wait_for_timeout(150);continue
        if await pg.is_visible('#choices.on'):
            i=await pg.evaluate(ANS);await pg.click(f'#choices [data-i="{i}"]')
            if shot and r==1: await pg.screenshot(path=shot)
        elif await pg.is_visible('#pad.on'):
            a=str(await pg.evaluate(ANS))
            for ch in a: await pg.click(f'#pad [data-k="{ch}"]')
            await pg.click('#pad [data-k="ok"]')
        await pg.wait_for_timeout(250)
    return -1
async def tap_node(pg,i):
    await pg.wait_for_selector(f'[data-anode="{i}"]:not([disabled])',timeout=10000)
    await pg.eval_on_selector(f'[data-anode="{i}"]','e=>e.click()')
    await pg.wait_for_selector('#advSheet:not([hidden])',timeout=8000)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="2"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.click('[data-s=math]');await pg.click('#advBtn');await pg.wait_for_timeout(500)
        await pg.screenshot(path='tests/out_adv_map.png')
        print('open nodes',await pg.eval_on_selector_all('.anode:not(:disabled)','e=>e.length'))
        # stop 1: fight
        await tap_node(pg,0);await pg.wait_for_timeout(300);await pg.screenshot(path='tests/out_adv_sheet.png');await pg.click('#advGo');await pg.wait_for_timeout(500)
        print('foe',await pg.text_content('#bFoeName'),'hp',await pg.evaluate('()=>[window.__bb.S.bt.foe.hp,window.__bb.S.bt.foe.max]'))
        await pg.screenshot(path='tests/out_adv_fight.png')
        r=await play(pg);await pg.wait_for_timeout(1500)
        print('fight rounds',r,'|',await pg.text_content('#bRes h2'),'| stars',await pg.eval_on_selector_all('#bRes .astars i.on','e=>e.length'))
        await pg.screenshot(path='tests/out_adv_result.png')
        for _ in range(3):
            if await pg.is_visible('#reveal'): await pg.click('#rvOk');await pg.wait_for_timeout(400)
        if not await pg.locator('[data-advgo="1"]').count():
            # a slow machine can lose the fight on time; the rest of this test is about the next stops, so record a win
            print('fight lost on this run; recording a win to go on');await pg.evaluate("()=>window.__bb.advFinish({sid:'math',i:0,kind:'fight',ch:1},{win:true,hp:10,max:10,correct:5})");await pg.wait_for_timeout(500)
        # stop 2: puzzle via "Next stop"
        await pg.click('[data-advgo="1"]');await pg.wait_for_timeout(400)
        print('puzzle dots',await pg.eval_on_selector_all('#dots .dot','e=>e.length'))
        r=await play(pg);await pg.wait_for_timeout(800)
        print('puzzle',r,'|',await pg.text_content('#bRes h2'),'| stars',await pg.eval_on_selector_all('#bRes .astars i.on','e=>e.length'))
        # stop 3: chest
        await pg.click('[data-advmap]');await pg.wait_for_timeout(300);await tap_node(pg,2);await pg.click('#advGo');await pg.wait_for_timeout(500)
        print('coins after chest',await pg.evaluate('()=>JSON.parse(localStorage.mq_inv)'))
        # jump to the boss
        await pg.evaluate('''()=>{const a=JSON.parse(localStorage.mq_adv);const k=Object.keys(a)[0];a[k].r.math.stars=[3,3,3,1,1,3,1,1,3,1,1,0];a[k].ts=Date.now();localStorage.mq_adv=JSON.stringify(a)}''')
        await pg.eval_on_selector('[data-areg="spell"]','e=>e.click()');await pg.eval_on_selector('[data-areg="math"]','e=>e.click()');await pg.wait_for_selector('[data-anode="11"]:not([disabled])',timeout=10000);await pg.wait_for_timeout(400)
        await pg.screenshot(path='tests/out_adv_map2.png')
        await tap_node(pg,11);await pg.click('#advGo');await pg.wait_for_timeout(600)
        print('boss team',await pg.eval_on_selector_all('#dTeam .dmem','e=>e.length'),'level',await pg.evaluate('()=>window.__bb.S.level'))
        r=await play(pg);await pg.wait_for_timeout(1500)
        print('boss state',await pg.evaluate('()=>{const d=window.__bb.S.dg;return d&&{round:d.st.round,boss:[d.st.boss.hp,d.st.boss.max],team:d.st.team.map(m=>[m.char,m.hp,m.down,m.correct,m.answered])}}'));print('boss',r,'|',await pg.text_content('#bRes h2'),'| stars',await pg.eval_on_selector_all('#bRes .astars i.on','e=>e.length'))
        await pg.screenshot(path='tests/out_adv_boss.png')
        # a normal battle afterwards is not an adventure
        for _ in range(3):
            if await pg.is_visible('#reveal'): await pg.click('#rvOk');await pg.wait_for_timeout(400)
        await pg.click('[data-advmap]');await pg.click('#advBack');await pg.click('#battleBtn');await pg.wait_for_timeout(300);await pg.click('#bsGo');await pg.wait_for_timeout(400)
        print('normal battle adv',await pg.evaluate('()=>window.__bb.S.bt.adv'),'foe',await pg.text_content('#bFoeName'))
        print('errors',errs);await b.close()
asyncio.run(main())
