"""Plays full battles against the computer and checks the flow. Run against a local server (BB_URL)."""
import asyncio,os,random
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':820,'height':1100})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="2"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        pet=await pg.eval_on_selector('#kids .kid use','e=>e.getAttribute("href")');print('starter pet',pet)
        await pg.click('[data-s=spell]');await pg.click('#battleBtn');await pg.wait_for_timeout(300)
        await pg.screenshot(path='tests/out_battle_setup.png')
        print('level chips',await pg.eval_on_selector_all('#bsLv .chip','e=>e.map(x=>x.textContent+(x.getAttribute("aria-pressed")=="true"?"*":""))'))
        for game in range(2):
            if game==0: await pg.click('#bsGo')
            await pg.wait_for_timeout(500);rounds=0;ults=[0,0]
            while rounds<80:
                if await pg.is_visible('#vBattle'):break
                if await pg.is_visible('#fb.on'):
                    if rounds==3: await pg.screenshot(path='tests/out_battle_round.png')
                    await pg.wait_for_timeout(250);await pg.click('#nextBtn');await pg.wait_for_timeout(150);continue
                if await pg.is_visible('#ultBtn') and await pg.is_enabled('#ultBtn'): await pg.click('#ultBtn');ults[0]+=1
                elif await pg.is_visible('#skBtn') and await pg.is_enabled('#skBtn') and random.random()<.6: await pg.click('#skBtn');ults[1]+=1
                if await pg.is_visible('#pad.on'):
                    await pg.click('#pad [data-k="1"]');await pg.click('#pad [data-k="ok"]')
                elif await pg.is_visible('#choices.on'):
                    i=await pg.evaluate('()=>{const S=window.__bb.S;const q=S.qs[S.i];return game_win?q.ans:Math.floor(Math.random()*2)}'.replace('game_win','true' if game==1 else 'false'))
                    await pg.click(f'#choices [data-i="{i}"]')
                rounds+=1;await pg.wait_for_timeout(150)
            await pg.wait_for_timeout(1500)
            print('game',game,'rounds',rounds,'ults/skills armed',ults,'result:',(await pg.text_content('#bRes h2')),'| stats',(await pg.inner_text('#bRes ul')).replace('\n',' '))
            # a win can unlock a buddy; close every unlock card (they can queue) before going on
            await pg.wait_for_timeout(1200)
            for _ in range(4):
                if await pg.is_visible('#reveal'): await pg.click('#rvOk');await pg.wait_for_timeout(500)
            if game==0:
                await pg.screenshot(path='tests/out_battle_result.png')
                await pg.click('[data-again]');await pg.wait_for_timeout(300);await pg.click('#bsGo')
        # forfeit
        await pg.click('[data-again]');await pg.wait_for_timeout(300);await pg.click('#bsGo');await pg.wait_for_timeout(600)
        await pg.click('#quitBtn');t=await pg.text_content('#quitBtn');await pg.click('#quitBtn');await pg.wait_for_timeout(800)
        print('forfeit arm text',t,'| result',await pg.text_content('#bRes h2'))
        await pg.click('#bHome');await pg.click('#navHist');await pg.wait_for_timeout(300);print('scores',await pg.text_content('#bstats'))
        # normal round still works after battles
        await pg.click('#navPlay');await pg.click('#startBtn');await pg.wait_for_timeout(500)
        print('normal hud hidden',await pg.eval_on_selector('#bhud','e=>e.hidden'),'dots',await pg.locator('#dots .dot').count())
        print('errors',errs);await b.close()
asyncio.run(main())
