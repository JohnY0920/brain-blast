"""Adventure overworld: branching roads (both forks open after stop 2, a stop opens when a road into it has a star),
the buddy walks along open roads to the tapped stop, wandering monsters are optional 3-question fights that disappear for
the day when beaten, "Next stop" follows the roads, and old straight-line progress still opens the boss."""
import asyncio,os
from playwright.async_api import async_playwright
from e2e_events import ANS
U=os.environ.get('BB_URL','http://localhost:5173/')
KID="JSON.parse(localStorage.mq_settings).guests[0].id"
async def setstars(pg,stars):
    await pg.evaluate(f"st=>{{const a={{}};a[{KID}]={{r:{{math:{{stars:st}}}},ts:Date.now()}};localStorage.mq_adv=JSON.stringify(a)}}",stars)
    await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);await pg.click('#advBtn');await pg.wait_for_timeout(700)
async def openset(pg):return await pg.eval_on_selector_all('[data-anode]','b=>b.filter(x=>!x.disabled).map(x=>+x.dataset.anode)')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':400,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
        await pg.evaluate(f"()=>{{const v=JSON.parse(localStorage.mq_inv||'{{}}');v[{KID}]=Object.assign(v[{KID}]||{{}},{{tut:3}});localStorage.mq_inv=JSON.stringify(v)}}")
        await setstars(pg,[3,2,0,0,0,0,0,0,0,0,0,0]);o=await openset(pg);print('after stops 1-2: open',o);assert o==[0,1,2,4]
        await pg.locator('#advVp').screenshot(path='/tmp/advmap.png')
        await setstars(pg,[3,2,3,1,0,0,0,0,0,0,0,0]);o=await openset(pg);print('after the chest road: open',o);assert o==[0,1,2,3,4,6]
        # walk: avatar starts on the furthest stop with stars (3), walks 3 -> 1 -> 4 along open roads
        pos0=await pg.eval_on_selector('#advMe','e=>e.style.top');await pg.eval_on_selector('[data-anode="4"]','e=>e.click()')
        await pg.wait_for_timeout(250);assert not await pg.is_visible('#advSheet');print('walking, sheet not yet open')
        await pg.wait_for_selector('#advSheet:not([hidden])',timeout=5000);pos1=await pg.eval_on_selector('#advMe','e=>e.style.top')
        print('walked',pos0,'->',pos1,'| sheet:',await pg.inner_text('#advBody h2'));assert pos0!=pos1 and 'Stop 5' in await pg.inner_text('#advBody h2')
        await pg.click('#advNo')
        # a wandering monster: optional quick fight
        n=await pg.locator('.awild').count();print('wandering monsters on open roads:',n);assert n>=1
        ei=await pg.eval_on_selector('.awild','e=>e.dataset.awild');await pg.eval_on_selector('.awild','e=>e.click()');await pg.wait_for_timeout(300)
        t=await pg.inner_text('#advBody');assert 'Walk past' in t and 'Fight' in t
        c0=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].coins||0")
        await pg.click('#advWildGo');await pg.wait_for_timeout(600);print('fight dots',await pg.eval_on_selector_all('#dots .dot','e=>e.length'));assert await pg.eval_on_selector_all('#dots .dot','e=>e.length')==3
        for r in range(40):
            if await pg.is_visible('#vBattle'):break
            if await pg.is_visible('#reveal'):await pg.click('#rvOk');continue
            if await pg.is_visible('#fb.on'):
                try:await pg.click('#nextBtn',timeout=3000)
                except Exception:pass
                continue
            if await pg.is_visible('#choices.on'):
                i=await pg.evaluate(ANS);await pg.click(f'#choices [data-i="{i}"]')
            elif await pg.is_visible('#pad.on'):
                for ch in str(await pg.evaluate(ANS)):await pg.click(f'#pad [data-k="{ch}"]',force=True)
                await pg.click('#pad [data-k="ok"]',force=True)
            await pg.wait_for_timeout(200)
        await pg.wait_for_timeout(600);res=await pg.inner_text('#bRes');print('wild result:',res.replace('\n',' | ')[:90]);assert 'You beat it' in res
        c1=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].coins||0");print('coins',c0,'->',c1);assert c1>=c0+6
        if await pg.is_visible('#reveal'):await pg.click('#rvOk')
        await pg.click('[data-advmap]');await pg.wait_for_timeout(700)
        left=await pg.eval_on_selector_all('.awild[data-wsid="math"][data-wch="1"]','b=>b.map(x=>x.dataset.awild)');print('monsters left',left);assert ei not in left
        # old straight-line progress still opens the boss; "Next stop" after stop 4 points down the road to stop 7
        await setstars(pg,[3,3,3,1,1,3,1,1,3,1,1,0]);o=await openset(pg);assert 11 in o;print('old progress: boss open')
        nxt=await pg.evaluate("()=>{const r={stars:[3,3,3,0,0,0,0,0,0,0,0,0]};const N=window.__bb.advNext;return [N(r,3),N(r,1),N({stars:[3,3,3,3,3,3,0,0,0,0,0,0]},1)]}")
        print('next stops',nxt);assert nxt==[6,4,2]
        # Chinese
        await pg.evaluate("()=>{localStorage.mq_lang=JSON.stringify('zh')}");await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);await pg.click('#advBtn');await pg.wait_for_timeout(700)
        if await pg.locator('.awild').count():
            await pg.eval_on_selector('.awild','e=>e.click()');await pg.wait_for_timeout(300);t=await pg.inner_text('#advBody');print('zh:',t.replace('\n',' ')[:60]);assert '野生怪兽' in t
        print('errors',errs);await b.close()
asyncio.run(main())
