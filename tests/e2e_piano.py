"""Piano masters: the subject appears, a round plays to the end in English and Chinese, listening questions show the
listen button and play a melody without errors. Also runs every melody through the offline renderer."""
import asyncio
from playwright.async_api import async_playwright
import os
U=os.environ.get('BB_URL','http://localhost:5173/')
async def round_(pg):
    seen_listen=0
    await pg.click('#startBtn');await pg.wait_for_timeout(600)
    for i in range(80):
        if await pg.is_visible('#vDone'):break
        if await pg.is_visible('#fb.on'):
            await pg.click('#nextBtn');await pg.wait_for_timeout(150);continue
        if await pg.locator('#listenBtn').count():seen_listen+=1
        await pg.click('#choices [data-i="0"]');await pg.wait_for_timeout(150)
    await pg.wait_for_timeout(900);assert await pg.is_visible('#vDone');return seen_listen
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':820,'height':1000})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console:'+m.text))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(1000)
        await pg.fill('#gName','Amy');await pg.click('[data-gg="3"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.click('.kid >> nth=0');await pg.wait_for_timeout(200)
        assert await pg.locator('[data-s="piano"]').count()==1;await pg.click('[data-s="piano"]');await pg.wait_for_timeout(300)
        print('subject:',await pg.inner_text('[data-s="piano"] b'))
        locked=await pg.locator('#levels [data-g][disabled], #levels .lock, #levels svg rect').count()
        chips=await pg.locator('#levels [data-g]').count();print('piano level chips',chips,'locked',locked);assert chips>=9 and locked==0
        n=await round_(pg);print('round done, listening questions:',n)
        # every melody renders offline (same path the phone uses)
        bad=await pg.evaluate("""async()=>{const out=[];for(const id in PIANO_MEL){try{const u=await renderMel(PIANO_MEL[id][1],PIANO_MEL[id][0]);if(!u)out.push(id)}catch(e){out.push(id+':'+e.message)}}return out}""")
        print('melodies that failed to render:',bad);assert not bad
        miss=await pg.evaluate("async()=>{const out=[];for(const id in PIANO_CLIP){const r=await fetch('/piano/'+id+'.mp3');if(!r.ok||!(r.headers.get('content-type')||'').includes('audio'))out.push(id)}return out}")
        print('clips missing:',miss);assert not miss
        nb=await pg.evaluate("async()=>{for(let i=0;i<30&&Object.keys(PN.buf).length<21;i++)await new Promise(r=>setTimeout(r,200));return Object.keys(PN.buf).length}")
        print('piano note samples loaded:',nb);assert nb==21
        u=await pg.evaluate("async()=>await renderSeq([60,64,67,[60,64,67]],.5)");assert u and u.startswith('blob:');print('ear sound renders on piano samples')
        src=await pg.evaluate("()=>{playMel('elise');return AU.el?AU.el.src:''}");print('clip playing:',src);assert src.endswith('/piano/elise.mp3')
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        await pg.evaluate("()=>localStorage.setItem('mq_lang',JSON.stringify('zh'))")
        await pg.reload();await pg.wait_for_timeout(900)
        if await pg.locator('.kid').count():await pg.click('.kid >> nth=0')
        await pg.click('[data-s="piano"]');await pg.wait_for_timeout(200)
        print('subject (zh):',await pg.inner_text('[data-s="piano"] b'))
        await round_(pg);print('zh round done')
        print('errors',errs);assert not errs
        await b.close()
asyncio.run(main())
