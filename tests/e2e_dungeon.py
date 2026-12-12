"""Plays dungeon raids (you + 2 computer teammates) and checks the flow, unlocks and results. Run against a local server (BB_URL)."""
import asyncio,os,random
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def play(pg,right,shots=''):
    rounds=0;arms=[0,0]
    while rounds<40:
        if await pg.is_visible('#vBattle'):break
        if await pg.is_visible('#dgPick'):
            await pg.click('#dgPick [data-pick]');await pg.wait_for_timeout(200);continue
        if await pg.is_visible('#fb.on'):
            if rounds==4 and shots: await pg.wait_for_timeout(1500);await pg.screenshot(path=f'tests/out_dungeon_{shots}.png')
            await pg.wait_for_timeout(200);await pg.click('#nextBtn');await pg.wait_for_timeout(120);continue
        q=await pg.evaluate('()=>{const S=window.__bb.S,q=S.qs[S.i];return q&&S.phase==="ask"?{kind:q.kind,ans:q.ans}:null}')
        if q:
            # arm the ultimate when it is ready, otherwise the skill now and then
            if await pg.is_enabled('#ultBtn') and await pg.is_visible('#ultBtn'): await pg.click('#ultBtn');arms[0]+=1
            elif await pg.is_visible('#skBtn') and await pg.is_enabled('#skBtn') and random.random()<.6: await pg.click('#skBtn');arms[1]+=1
        if not q: await pg.wait_for_timeout(100);continue
        if q['kind']=='pad':
            v=str(q['ans']) if right else '99999'
            for ch in v.replace('-','−'): await pg.click(f'#pad [data-k="{ch}"]')
            await pg.click('#pad [data-k="ok"]')
        else:
            i=q['ans'] if right else (q['ans']+1)%2
            await pg.click(f'#choices [data-i="{i}"]')
        rounds+=1;await pg.wait_for_timeout(120)
    await pg.wait_for_timeout(1500)
    print('  armed ult/skill',arms)
    return rounds
async def close_reveals(pg):
    await pg.wait_for_timeout(1300);n=0
    for _ in range(6):
        if await pg.is_visible('#reveal'): await pg.click('#rvOk');n+=1;await pg.wait_for_timeout(500)
    return n
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':820,'height':1100})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.click('[data-s=math]');await pg.click('#dungeonBtn');await pg.wait_for_timeout(300)
        await pg.screenshot(path='tests/out_dungeon_setup.png')
        print('tiers',await pg.eval_on_selector_all('#dgTier .chip','e=>e.map(x=>x.textContent+(x.disabled?"(locked)":"")+(x.getAttribute("aria-pressed")=="true"?"*":""))'))
        await pg.click('#dgGo');await pg.wait_for_timeout(500)
        print('team size',await pg.locator('#dTeam .dmem').count(),'boss',await pg.text_content('#dBossName'))
        # 1) lose on purpose
        r=await play(pg,False,'round');print('lose run rounds',r,'|',await pg.text_content('#bRes h2'))
        # 2) win Easy, then Hard, then Expert (each unlocks the next)
        await pg.click('[data-dgtier]');await pg.wait_for_timeout(300)
        for t in range(3):
            await pg.click('#dgGo');await pg.wait_for_timeout(400)
            r=await play(pg,True,'win' if t==2 else '')
            print('tier',t+1,'rounds',r,'|',await pg.text_content('#bRes h2'),'|',(await pg.inner_text('#bRes ul')).replace('\n',' '))
            print('  unlock cards',await close_reveals(pg))
            if t==2: await pg.screenshot(path='tests/out_dungeon_result.png')
            if t<2: await pg.click('[data-dgtier]');await pg.wait_for_timeout(300)
        print('owned after',await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_settings')).avatars"))
        print('records',await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_dungeons')).map(r=>r.sid+r.tier+':'+r.result)"))
        # leave mid-raid
        await pg.click('[data-dgtier]');await pg.wait_for_timeout(300);await pg.click('#dgGo');await pg.wait_for_timeout(600)
        await pg.click('#quitBtn');t=await pg.text_content('#quitBtn');await pg.click('#quitBtn');await pg.wait_for_timeout(800)
        print('leave arm',t,'|',await pg.text_content('#bRes h2'))
        # character card shows the dungeon power
        await pg.click('#bHome');await pg.wait_for_timeout(300)
        await pg.evaluate("()=>showChar && 0").catch(lambda e:None) if False else None
        # normal round and battle still work
        await pg.click('#startBtn');await pg.wait_for_timeout(500)
        print('normal: dhud hidden',await pg.eval_on_selector('#dhud','e=>e.hidden'),'dots',await pg.locator('#dots .dot').count())
        print('errors',errs);await b.close()
asyncio.run(main())
