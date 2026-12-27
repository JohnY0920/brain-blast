"""Background audio (with Chrome's real autoplay rule: sound only after a user gesture). The music starts on the first tap (also a plain click/touchend: Safari needs a full tap, not pointerdown);
when the page is hidden (browser minimised, another tab, phone locked) it fades out and the audio context is suspended;
when the page is visible again the music picks up again (the mute gain is never touched by hiding), a context parked while
visible is woken by the music loop, the parent area's sound check shows the state and log and can restart sound, and if the browser refuses to resume without a tap
(Safari), the next tap or click wakes it."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
VIS="v=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))}"
AU="()=>window.__bb.audio"
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox','--autoplay-policy=user-gesture-required'])
        pg=await b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
        await pg.evaluate("()=>{localStorage.mq_music=JSON.stringify(true);localStorage.mq_mute=JSON.stringify(false)}")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700)
        a=await pg.evaluate(AU);print('fresh page, no tap yet:',a);assert not a['music']
        # Chrome's real rule: no sound before the user taps. One real click on the page starts the music
        await pg.mouse.click(5,300);await pg.wait_for_timeout(600)
        a=await pg.evaluate(AU);print('after a click:',a);assert a['ctx']=='running' and a['music'] and a['gain']>.9
        await pg.evaluate(VIS,'hidden');await pg.wait_for_timeout(400)
        a=await pg.evaluate(AU);print('hidden:',a);assert a['ctx']=='suspended' and not a['music'] and a['gain']>.9
        await pg.evaluate(VIS,'visible');await pg.wait_for_timeout(400)
        a=await pg.evaluate(AU);print('visible again:',a);assert a['ctx']=='running' and a['music'] and a['gain']>.9
        # Safari: resume without a tap is refused; the next tap wakes it
        await pg.evaluate(VIS,'hidden');await pg.wait_for_timeout(400)
        await pg.evaluate("()=>{const c=window.__bb.ac,r=c.resume.bind(c);window.__tap=false;c.resume=()=>window.__tap?r():Promise.reject(new Error('needs a tap'))}")
        await pg.evaluate(VIS,'visible');await pg.wait_for_timeout(400)
        a=await pg.evaluate(AU);print('visible, resume refused:',a);assert a['ctx']=='suspended'
        await pg.evaluate("()=>{window.__tap=true;document.body.dispatchEvent(new Event('touchend',{bubbles:true}))}");await pg.wait_for_timeout(500)
        a=await pg.evaluate(AU);print('after a tap:',a);assert a['ctx']=='running' and a['music'] and a['gain']>.9
        # mute and unmute still work; music off stays off after coming back
        # the browser parks the context while the page is visible (another app took the sound): the music loop wakes it
        await pg.evaluate("()=>window.__bb.ac.suspend()");await pg.wait_for_timeout(1800);a=await pg.evaluate(AU);print('parked while visible -> woken:',a);assert a['ctx']=='running' and a['music']
        # a busy main thread (0.8 s) must not stop the music
        await pg.evaluate("()=>{const t=performance.now();while(performance.now()-t<800);}");await pg.wait_for_timeout(400);a=await pg.evaluate(AU);print('after a busy moment:',a);assert a['ctx']=='running' and a['music']
        await pg.click('#muteBtn');await pg.wait_for_timeout(300);a=await pg.evaluate(AU);assert a['gain']<.05
        await pg.click('#muteBtn');await pg.wait_for_timeout(300);a=await pg.evaluate(AU);print('mute and unmute:',a);assert a['gain']>.9 and a['music']
        await pg.evaluate("()=>{window.__bb.S.music=false}");await pg.evaluate(VIS,'hidden');await pg.wait_for_timeout(200);await pg.evaluate(VIS,'visible');await pg.wait_for_timeout(300)
        a=await pg.evaluate(AU);print('music off, back:',a);assert not a['music']
        # sound check in the parent area: state table, event log, restart
        await pg.evaluate("()=>{window.__bb.S.music=true}");await pg.click('#setBtn');await pg.wait_for_timeout(200);await pg.click('#parentBtn');await pg.wait_for_timeout(200)
        for _ in range(2):
            await pg.fill('#parPin','1234');await pg.click('#parGo');await pg.wait_for_timeout(250)
        await pg.click('[data-ptab="settings"]');await pg.click('#parSndD summary');await pg.wait_for_timeout(300)
        box=await pg.inner_text('#parSndBox');print('sound check:',box.replace('\n',' | ')[:260]);assert 'Sound engine' in box and 'running' in box and 'page hidden' in box
        await pg.click('#sndRestart');await pg.wait_for_timeout(700);a=await pg.evaluate(AU);box=await pg.inner_text('#parSndBox');print('after restart:',a);assert a['ctx']=='running' and a['music'] and 'restart sound' in box
        print('errors',errs);await b.close()
asyncio.run(main())
