"""Parent area: PIN, report, daily limit and quiet hours (lock screen + PIN unlock), and the anonymous stats ping. Run against BB_URL."""
import asyncio,os,json
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':400,'height':860});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and errs.append('console:'+m.text))
        sent=[]
        async def route(r):
            sent.append(json.loads(r.request.post_data or '{}'));await r.fulfill(status=201,body='')
        await pg.route('**/rest/v1/bb_sessions',route)
        await pg.goto(U+'?bbtest&bbstats');await pg.wait_for_timeout(800)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        kid=await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_settings')).guests[0].id")
        # fake 3 weeks of play time so the report has something to show
        await pg.evaluate("""kid=>{const u={dx:{[kid]:{}}};for(let i=0;i<21;i++){const d=new Date(Date.now()-i*864e5),ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
          const h=[16,17,19,20][i%4],s=i?600+((i*7)%5)*300:1200;u.dx[kid][ds]={s,h:{[h]:s},sub:{math:s*.6,geo:s*.3,menu:s*.1},m:{normal:s*.5,dungeon:s*.4,menu:s*.1}}}
          localStorage.setItem('mq_usage',JSON.stringify(u));
          const d=new Date(),ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,a=JSON.parse(localStorage.getItem('mq_inv')||'{}');
          a[kid]=Object.assign(a[kid]||{items:{},xp:{}},{coins:42,led:{[ds]:{i:{practice:30,quests:50},o:{shop:45}}}});localStorage.setItem('mq_inv',JSON.stringify(a))}""",kid)
        await pg.reload();await pg.wait_for_timeout(900)
        # the parent area is one tap away in the top bar (behind the PIN)
        await pg.click('#navPar');await pg.wait_for_timeout(200);assert await pg.is_visible('#parSheet');print('top-bar Parents opens the parent area')
        print('gate:',await pg.text_content('#parBody p'))
        await pg.fill('#parPin','1234');await pg.click('#parGo');await pg.fill('#parPin','1234');await pg.click('#parGo');await pg.wait_for_timeout(300)
        print('stats tiles',(await pg.inner_text('#parBody .pstats')).replace('\n',' '))
        body=await pg.inner_text('#parBody');i=body.find('Coins');print('coins:',body[i:i+160].replace('\n',' '))
        assert '80' in body[i:i+120] and 'Daily quests' in body and 'Shop items' in body
        await pg.screenshot(path='tests/out_parent_report.png',full_page=False)
        # share card: a picture of the week opens (no share sheet in headless Chromium)
        await pg.click('#shareCard');await pg.wait_for_selector('#wkView img',timeout=8000)
        w=await pg.evaluate("()=>new Promise(r=>{const i=document.querySelector('#wkView img');if(i.complete)r(i.naturalWidth+'x'+i.naturalHeight);else i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight)})")
        print('share card:',w);assert w=='1080x1350' and await pg.locator('#wkView a[download]').count()==1
        await pg.click('#wkClose')
        await pg.click('[data-ptab="settings"]');await pg.wait_for_timeout(150);assert await pg.locator('#parSndD').count()==0 and await pg.locator('[data-ptry]').count()==0;await pg.click('[data-pmin="15"]');await pg.wait_for_timeout(200)
        await pg.click('#parClose');await pg.wait_for_timeout(200)
        lim=await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_parent')).lim");print('limit saved',lim)
        await pg.click('#startBtn');await pg.wait_for_timeout(500)
        print('lock shown',await pg.is_visible('#lockSheet'),'|',await pg.text_content('#lockBody h2'))
        await pg.screenshot(path='tests/out_parent_lock.png')
        await pg.click('#lockSheet summary');await pg.fill('#lockPin','9999');await pg.click('[data-lact="15"]');await pg.wait_for_timeout(200)
        print('wrong pin msg',await pg.text_content('#lockMsg'))
        await pg.fill('#lockPin','1234');await pg.click('[data-lact="15"]');await pg.wait_for_timeout(300)
        print('after +15: lock hidden',await pg.is_hidden('#lockSheet'))
        await pg.click('#startBtn');await pg.wait_for_timeout(600);print('round started',await pg.is_visible('#vPlay'))
        await pg.click('#quitBtn');await pg.wait_for_timeout(300)
        # quiet hours around now
        await pg.evaluate("""kid=>{const p=JSON.parse(localStorage.getItem('mq_parent'));const h=new Date().getHours();p.lim[kid]={from:String((h+23)%24).padStart(2,'0')+':00',to:String((h+1)%24).padStart(2,'0')+':00'};localStorage.setItem('mq_parent',JSON.stringify(p))}""",kid)
        if await pg.is_visible('#vBattle'): await pg.click('#bHome')
        await pg.evaluate("()=>{const b=document.querySelector('#homeBtn');b&&b.click()}");await pg.wait_for_timeout(300)
        await pg.click('#dungeonBtn');await pg.wait_for_timeout(400)
        print('quiet lock',await pg.is_visible('#lockSheet'),'|',await pg.text_content('#lockBody h2'))
        await pg.click('#lockSheet summary');await pg.fill('#lockPin','1234');await pg.click('[data-lact="quiet"]');await pg.wait_for_timeout(300)
        await pg.click('#dungeonBtn');await pg.wait_for_timeout(300);print('dungeon sheet after allow',await pg.is_visible('#dgSheet'))
        await pg.click('#dgCancel')
        # forgot PIN path
        await pg.click('#setBtn');await pg.click('#parentBtn');await pg.click('#parForgot');q=await pg.text_content('#parBody p')
        import re;a,b2=map(int,re.findall(r'(\d+) × (\d+)',q)[0]);await pg.fill('#parQ',str(a*b2));await pg.click('#parGo');await pg.wait_for_timeout(200)
        print('forgot ->',await pg.text_content('#parBody p'));await pg.click('#parClose')
        # stats ping: be active for a while, then leave the page
        for _ in range(4): await pg.mouse.click(5,5);await pg.wait_for_timeout(5000)
        await pg.evaluate("()=>dispatchEvent(new Event('pagehide'))");await pg.wait_for_timeout(800)
        print('stats sent',sent[:1])
        print('errors',errs);await b.close()
asyncio.run(main())
