import asyncio
from playwright.async_api import async_playwright
import os,sys
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':820,'height':1000})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console:'+m.text))
        await pg.goto(U);await pg.wait_for_timeout(1200)
        print('sheet open on first visit:',await pg.is_visible('#guestSheet'))
        await pg.screenshot(path='tests/out_w_first.png')
        await pg.fill('#gName','Amy');await pg.click('[data-gg="3"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.click('#addGuest');await pg.fill('#gName','Mom');await pg.click('[data-gg="0"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        print('players:',await pg.eval_on_selector_all('.kid b','e=>e.map(x=>x.textContent)'))
        print('rule (rewards off):',await pg.text_content('#rewardRule'))
        await pg.click('.kid >> nth=0')
        print('$1 tags off:',await pg.locator('#levels .tag').count())
        await pg.click('#setBtn');await pg.click('[data-rew="true"]');await pg.click('#setOk');await pg.wait_for_timeout(200)
        print('$1 tags on:',await pg.locator('#levels .tag').count());print('rule (on):',await pg.text_content('#rewardRule'))
        await pg.screenshot(path='tests/out_w_home.png',full_page=True)
        await pg.click('#startBtn');await pg.wait_for_timeout(600)
        for i in range(80):
            if await pg.is_visible('#vDone'):break
            if await pg.is_visible('#fb.on'):
                await pg.click('#nextBtn');await pg.wait_for_timeout(150);continue
            if await pg.is_visible('#pad.on'):
                await pg.evaluate("()=>{}")
                await pg.click('#pad [data-k=\"1\"]');await pg.click('#pad [data-k=\"ok\"]')
            else: await pg.click('#choices [data-i=\"0\"]')
            await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(1200)
        print('done visible:',await pg.is_visible('#vDone'),'|',await pg.text_content('#doneMsg'))
        await pg.click('#seeHist');await pg.wait_for_timeout(400)
        print('pay panel shown (rewards on, kid):',await pg.eval_on_selector('#payPanel','e=>e.style.display!=="none"'))
        print('sync note:',await pg.text_content('#sync'))
        await pg.screenshot(path='tests/out_w_hist.png',full_page=True)
        await pg.reload();await pg.wait_for_timeout(800)
        print('after reload players:',await pg.eval_on_selector_all('.kid b','e=>e.map(x=>x.textContent)'),'sheet:',await pg.is_visible('#guestSheet'))
        for _ in range(2):
            d=pg.locator('[data-del]').first;await d.click();await d.click();await pg.wait_for_timeout(200)
        print('after delete all, first-run text:',await pg.is_visible('#firstRun'),'homeMain hidden:',not await pg.is_visible('#homeMain'))
        await pg.click('#navHist');await pg.wait_for_timeout(300);print('scores w/o players opens sheet:',await pg.is_visible('#guestSheet'))
        r=await pg.request.get(U+'manifest.webmanifest');print('manifest',r.status)
        r=await pg.request.get(U+'sw.js');print('sw',r.status,'version replaced:','__VERSION__' not in await r.text())
        print('errors',errs)
        await b.close()
asyncio.run(main())
