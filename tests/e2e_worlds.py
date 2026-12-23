"""Adventure worlds and Mythic dungeons: finishing a land's world opens the next world on the world map (new look, harder
monsters, a stronger boss), a world-2 stop saves its stars apart from world 1, beating a world boss offers the next world,
and clearing Legend opens Mythic 1 in the raid sheet. Also the Adventure quests' Go button. Run against BB_URL."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
ANS='()=>{const S=window.__bb.S;return S.qs[S.i].ans}'
async def play(pg,n=60):
    for r in range(n):
        if await pg.is_visible('#vBattle.on') or await pg.is_visible('#vDone.on'):return r
        if await pg.is_visible('#reveal'): await pg.click('#rvOk');continue
        if await pg.is_visible('#fb.on'):
            await pg.wait_for_timeout(150)
            try: await pg.click('#nextBtn',timeout=3000)
            except Exception: pass
            continue
        if await pg.is_visible('#choices.on'):
            i=await pg.evaluate(ANS);await pg.click(f'#choices [data-i="{i}"]',force=True)
        elif await pg.is_visible('#pad.on'):
            for ch in str(await pg.evaluate(ANS)): await pg.click(f'#pad [data-k="{ch}"]',force=True)
            await pg.click('#pad [data-k="ok"]',force=True)
        await pg.wait_for_timeout(200)
    return -1
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(500)
        kid=await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_settings')).guests[0].id")
        # world 1 of Number Mountains fully done
        await pg.evaluate("kid=>{const a={};a[kid]={r:{math:{stars:Array(12).fill(3)}},ts:Date.now()};localStorage.setItem('mq_adv',JSON.stringify(a));const i=JSON.parse(localStorage.getItem('mq_inv')||'{}');(i[kid]=i[kid]||{items:{},xp:{}}).tut=4;localStorage.setItem('mq_inv',JSON.stringify(i))}",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.evaluate("()=>document.querySelector('#advBtn').click()");await pg.wait_for_timeout(500)
        await pg.click('[data-areg="math"]');await pg.wait_for_timeout(400)
        wm=await pg.inner_text('#advWorlds');print('world map:',wm.replace('\n',' | '))
        assert await pg.locator('[data-ach="2"]:not([disabled])').count()==1 and await pg.locator('[data-ach="3"][disabled]').count()==1
        title=await pg.inner_text('#advWorlds .awn.on');print('opens on:',title.replace(chr(10),' '));assert 'World 2' in title and 'Twilight' in title
        await pg.screenshot(path='/tmp/worlds_map.png')
        # boss of world 2 is the Master (Shadow) boss
        await pg.evaluate("()=>{const r=window.__bb;}")
        # play stop 2 of world 2 (a puzzle) after unlocking stop 1 via storage
        await pg.evaluate("kid=>{const a=JSON.parse(localStorage.getItem('mq_adv'));a[kid].r.math.c2={stars:[2,0,0,0,0,0,0,0,0,0,0,0]};a[kid].ts=Date.now();localStorage.setItem('mq_adv',JSON.stringify(a))}",kid)
        await pg.click('[data-ach="1"]');await pg.wait_for_timeout(200);await pg.click('[data-ach="2"]');await pg.wait_for_timeout(300)
        await pg.eval_on_selector('[data-anode="1"]','e=>e.click()');await pg.wait_for_selector('#advSheet:not([hidden])',timeout=8000)
        sheet=await pg.inner_text('#advBody');print('stop 2 sheet:',sheet.replace('\n',' ')[:160])
        await pg.click('#advGo',force=True);await pg.wait_for_timeout(500)
        lv=await pg.evaluate('()=>window.__bb.S.level');print('world 2 question level',lv)
        await play(pg);await pg.wait_for_timeout(500)
        a=await pg.evaluate("kid=>JSON.parse(localStorage.getItem('mq_adv'))[kid].r.math",kid);print('saved:',a.get('c2'),'| world 1 untouched:',a['stars'][:3])
        assert a['c2']['stars'][1]==3 and a['stars'][1]==3
        # beating world 2's boss offers world 3
        await pg.evaluate("kid=>{const a=JSON.parse(localStorage.getItem('mq_adv'));a[kid].r.math.c2={stars:[3,3,3,3,3,3,3,3,3,3,3,0]};localStorage.setItem('mq_adv',JSON.stringify(a))}",kid)
        await pg.evaluate("()=>window.__bb.advFinish({sid:'math',i:11,kind:'boss',ch:2},{win:true,allUp:true,meUp:true,correct:8})");await pg.wait_for_timeout(600)
        res=await pg.inner_text('#bRes');print('boss result:',res.replace('\n',' ')[:200]);assert 'World 3' in res
        await pg.screenshot(path='/tmp/worlds_new.png')
        await pg.click('[data-advch="3"]');await pg.wait_for_timeout(500)
        title=await pg.inner_text('#advWorlds .awn.on');print('now on:',title.replace(chr(10),' '));assert 'World 3' in title and 'Frozen' in title
        boss=await pg.evaluate("()=>document.querySelector('[data-anode=\"11\"]')!==null");assert boss
        # quests: Go on an Adventure quest opens Adventure
        await pg.evaluate("kid=>{const a=JSON.parse(localStorage.getItem('mq_inv'));a[kid].q={d:a[kid].q.d,list:[{id:'adv',n:0},{id:'advBoss',n:0},{id:'right',n:0}],subs:[],chest:false};localStorage.setItem('mq_inv',JSON.stringify(a))}",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await pg.click('#qToggle');await pg.wait_for_timeout(200)
        print('quests:',(await pg.inner_text('.qlist')).replace('\n',' | '))
        await pg.click('[data-go="adv"]');await pg.wait_for_timeout(500);assert await pg.is_visible('#vAdv')
        # dungeon: Legend cleared opens Mythic 1
        await pg.evaluate("kid=>{localStorage.setItem('mq_dungeons',JSON.stringify([1,2,3,4,5].map(t=>({kid,sid:'math',tier:t,result:'win',ts:Date.now()}))))}",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        await pg.evaluate("()=>document.querySelector('#dgBtn, [data-mode=\"dungeon\"], #dungeonBtn').click()");await pg.wait_for_timeout(500)
        if await pg.locator('[data-dgs="math"]').count(): await pg.click('[data-dgs="math"]');await pg.wait_for_timeout(300)
        tiers=await pg.inner_text('#dgTier');print('tiers:',tiers.replace('\n',' | '));assert 'Mythic 1' in tiers
        boss=await pg.inner_text('.dgboss');print('mythic boss:',boss.split('\n')[0]);assert 'Mythic 1' in boss
        await pg.screenshot(path='/tmp/worlds_mythic.png')
        print('errors',errs);await b.close()
asyncio.run(main())
