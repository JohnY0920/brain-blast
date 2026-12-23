"""Background audio: when the page is hidden (browser minimised, another tab, phone locked) the music stops and the audio
context is suspended; when the page is visible again the music picks up again (if it is on)."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
VIS="v=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))}"
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
        await pg.evaluate("()=>{window.__bb.S.music=true}");await pg.click('#startBtn');await pg.wait_for_timeout(900)
        a=await pg.evaluate("()=>window.__bb.audio");print('playing:',a);assert a['ctx']=='running' and a['music']
        await pg.evaluate(VIS,'hidden');await pg.wait_for_timeout(400)
        a=await pg.evaluate("()=>window.__bb.audio");print('hidden:',a);assert a['ctx']=='suspended' and not a['music']
        await pg.evaluate(VIS,'visible');await pg.wait_for_timeout(400)
        a=await pg.evaluate("()=>window.__bb.audio");print('visible again:',a);assert a['ctx']=='running' and a['music']
        # music off stays off after coming back
        await pg.evaluate("()=>{window.__bb.S.music=false}");await pg.evaluate(VIS,'hidden');await pg.wait_for_timeout(200);await pg.evaluate(VIS,'visible');await pg.wait_for_timeout(300)
        a=await pg.evaluate("()=>window.__bb.audio");print('music off, back:',a);assert not a['music']
        print('errors',errs);await b.close()
asyncio.run(main())
