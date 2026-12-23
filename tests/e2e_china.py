"""Works without outside services (e.g. where Google or Supabase are slow or blocked): every request that leaves this
site is held forever; the page must still load fast, use its own fonts (no Google), and play a round. Cloud calls use
netFetch, which gives up after NET_TIMEOUT."""
import asyncio,os,time
from urllib.parse import urlparse
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':420,'height':900});host=urlparse(U).netloc;out=[]
        async def hold(route):
            out.append(route.request.url);await asyncio.sleep(60)
        await ctx.route(lambda url:urlparse(url).netloc!=host,hold)
        pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        t=time.time();await pg.goto(U+'?bbtest',wait_until='load',timeout=15000);dt=time.time()-t
        await pg.wait_for_timeout(600);fonts=await pg.evaluate("async()=>{await document.fonts.ready;return[document.fonts.check('700 20px Fredoka'),document.fonts.check('800 16px Nunito')]}")
        print('load',round(dt,2),'s | own fonts loaded',fonts,'| outside requests',[urlparse(u).netloc for u in out]);assert dt<5 and all(fonts) and not any('google' in u for u in out)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.click('#startBtn');await pg.wait_for_timeout(800);q=await pg.inner_text('#qText');print('round starts:',q[:40]);assert q.strip()
        to=await pg.evaluate("async()=>{const t=performance.now();try{await netFetch('https://example.invalid/x')}catch(e){};return Math.round(performance.now()-t)}")
        print('held cloud call gave up after',to,'ms');assert 9000<=to<=12000
        print('errors',errs);await b.close()
asyncio.run(main())
