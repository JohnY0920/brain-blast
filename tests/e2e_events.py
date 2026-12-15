"""Random and holiday events: the home event bars, the holiday gift, the merchant (half price, one each),
the Anime Realm portal (10 anime questions, rewards, closes after use), the holiday world boss, and Chinese text.
The page clock is fixed to Dec 20 so the winter festival is on. Run against BB_URL."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
ANS='()=>{const S=window.__bb.S;return S.qs[S.i].ans}'
INV="kid=>JSON.parse(localStorage.getItem('mq_inv'))[kid]"
async def play10(pg):
    for r in range(80):
        if await pg.is_visible('#vDone'):return r
        if await pg.is_visible('#reveal'): await pg.click('#rvOk');continue
        if await pg.is_visible('#fb.on'):
            await pg.wait_for_timeout(150)
            try: await pg.click('#nextBtn',timeout=3000)
            except Exception: pass
            continue
        if await pg.is_visible('#choices.on'):
            i=await pg.evaluate(ANS);await pg.click(f'#choices [data-i="{i}"]')
        elif await pg.is_visible('#pad.on'):
            for ch in str(await pg.evaluate(ANS)): await pg.click(f'#pad [data-k="{ch}"]',force=True)
            await pg.click('#pad [data-k="ok"]',force=True)
        await pg.wait_for_timeout(200)
    return -1
async def setev(pg,kid,ev):
    await pg.evaluate("""([kid,ev])=>{const a=JSON.parse(localStorage.getItem('mq_inv'));const d=new Date(),p=n=>String(n).padStart(2,'0');
      a[kid].ev=Object.assign({d:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`,portal:0,merch:0,mb:[],gift:0},ev);localStorage.setItem('mq_inv',JSON.stringify(a))}""",[kid,ev])
    await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':420,'height':900})
        await ctx.add_init_script("{const T=new Date('2026-12-20T10:00:00').getTime(),R=Date,o=R.now();class D extends R{constructor(...a){super(...(a.length?a:[T+(R.now()-o)]))}static now(){return T+(R.now()-o)}};window.Date=D}")
        pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(500)
        kid=await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_settings')).guests[0].id")
        # holiday bar and snow, no anime card on a fresh home
        assert await pg.locator('#holiBtn').count()==1 and await pg.locator('#snow').count()==1
        assert await pg.locator('#bonusBtn').count()==0 and await pg.locator('#merchBtn').count()==0
        print('holiday bar:',(await pg.inner_text('#holiBtn')).replace('\n',' '))
        c0=(await pg.evaluate(INV,kid)).get('coins',0)
        await pg.click('#holiBtn');await pg.wait_for_timeout(400)
        v=await pg.evaluate(INV,kid);print('gift: coins',c0,'->',v['coins'],'candy',v['items'].get('candy'));assert v['coins']==c0+20 and v['items'].get('candy')==1 and v['ev']['gift']==1
        await pg.screenshot(path='/tmp/ev_home.png')
        await pg.click('#holiBtn');await pg.wait_for_timeout(700)
        wb=await pg.inner_text('#wbBody');print('world boss:',wb.split('\n')[0:3]);assert 'Snow King' in wb
        await pg.screenshot(path='/tmp/ev_world.png')
        # merchant: half price, one each
        await setev(pg,kid,{'merch':1,'gift':1})
        await pg.evaluate("kid=>{const a=JSON.parse(localStorage.getItem('mq_inv'));a[kid].coins=100;localStorage.setItem('mq_inv',JSON.stringify(a))}",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.click('#merchBtn');await pg.wait_for_timeout(300)
        offers=await pg.eval_on_selector_all('[data-mbuy]','e=>e.map(x=>[x.dataset.mbuy,x.textContent])');print('offers',offers);assert len(offers)==3
        await pg.screenshot(path='/tmp/ev_merch.png')
        first=offers[0][0];await pg.click(f'[data-mbuy="{first}"]');await pg.wait_for_timeout(300)
        v=await pg.evaluate(INV,kid);price=int(offers[0][1].split()[-1]);print('bought',first,'coins',v['coins']);assert v['coins']==100-price and first in v['ev']['mb']
        assert await pg.locator(f'[data-mbuy="{first}"]').count()==0
        await pg.click('#merchOk');await pg.wait_for_timeout(200)
        # portal: card on home, 10 anime questions, reward, then closed
        await setev(pg,kid,{'portal':1,'gift':1})
        assert await pg.locator('#bonusBtn').count()==1
        await pg.screenshot(path='/tmp/ev_portal.png')
        c1=(await pg.evaluate(INV,kid))['coins']
        await pg.click('#bonusBtn');await pg.wait_for_timeout(600)
        q=await pg.evaluate('()=>window.__bb.S.qs.map(q=>q.prompt||q.q||"").slice(0,2)');print('realm q:',q)
        r=await play10(pg);print('played',r)
        await pg.wait_for_timeout(800)
        v=await pg.evaluate(INV,kid);loot=await pg.inner_text('#doneLoot');print('realm loot:',loot.replace('\n',' '),'| coins',c1,'->',v['coins'],'| portal',v['ev']['portal'])
        assert v['coins']==c1+50 and v['ev']['portal']==2
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        assert await pg.locator('#bonusBtn').count()==0
        # surprise rolls (random forced to 0 just for the roll): under 15 right today gives the merchant, then 15+ gives the portal
        await setev(pg,kid,{'gift':1})
        roll="kid=>{const r=Math.random;Math.random=()=>0;try{return window.__bb.evRoll(kid)}finally{Math.random=r}}"
        got=await pg.evaluate(roll,kid);v=await pg.evaluate(INV,kid);print('roll 1:',got,v['ev']);assert got=='merch' and v['ev']['merch']==1
        await pg.evaluate("kid=>{const a=JSON.parse(localStorage.getItem('mq_rounds')||'[]');a.push({id:'t1',kid,date:new Date().toISOString().slice(0,10),ts:Date.now(),subject:'math',type:'mix',level:3,score:9,total:10},{id:'t2',kid,date:new Date().toISOString().slice(0,10),ts:Date.now(),subject:'math',type:'mix',level:3,score:7,total:10});localStorage.setItem('mq_rounds',JSON.stringify(a))}",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        got=await pg.evaluate(roll,kid);v=await pg.evaluate(INV,kid);print('roll 2:',got,v['ev']);assert got=='portal' and v['ev']['portal']==1
        got=await pg.evaluate(roll,kid);print('roll 3:',got);assert got is None
        # Mystery Egg in the shop: 300 coins, hatches a buddy you do not have
        await pg.evaluate("kid=>{const a=JSON.parse(localStorage.getItem('mq_inv'));a[kid].coins=400;localStorage.setItem('mq_inv',JSON.stringify(a))}",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        n0=await pg.evaluate("kid=>(JSON.parse(localStorage.getItem('mq_settings')).avatars||{})[kid]?.length||0",kid)
        await pg.click('#shopBtn');await pg.wait_for_timeout(400);await pg.screenshot(path='/tmp/ev_shop.png')
        await pg.evaluate("()=>document.querySelector('#eggBuy').click()");await pg.wait_for_timeout(500)
        n1=await pg.evaluate("kid=>(JSON.parse(localStorage.getItem('mq_settings')).avatars||{})[kid]?.length||0",kid);v=await pg.evaluate(INV,kid)
        print('egg: buddies',n0,'->',n1,'coins',v['coins']);assert n1==n0+1 and v['coins']==100
        if await pg.is_visible('#reveal'): await pg.click('#rvOk')
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        # Chinese
        await pg.evaluate("()=>localStorage.setItem('mq_lang',JSON.stringify('zh'))")
        await setev(pg,kid,{'portal':1,'merch':1,'gift':0})
        t=await pg.inner_text('#bq');print('zh:',t.replace('\n',' | '));assert '传送门' in t and '流浪商人' in t and '冬日庆典' in t
        await pg.screenshot(path='/tmp/ev_zh.png')
        # other dates: Halloween, Canada Day, Easter 2027, and a plain week with its theme
        for day,want,boss in [('2026-10-28','Halloween','Pumpkin King'),('2027-07-01','Canada Day','Maple Moose'),('2027-03-27','Spring Egg Hunt','Giant Egg'),('2027-10-10','Thanksgiving','Gobble King'),('2027-02-13',"Valentine's Week",'Heart Golem'),('2027-02-08','Lunar New Year','Nian Beast'),('2027-05-12','Portal Week',None)]:
            c2=await b.new_context(viewport={'width':420,'height':900})
            await c2.add_init_script("{const T=new Date('%sT10:00:00').getTime(),R=Date,o=R.now();class D extends R{constructor(...a){super(...(a.length?a:[T+(R.now()-o)]))}static now(){return T+(R.now()-o)}};window.Date=D}"%day)
            p2=await c2.new_page();p2.on('pageerror',lambda e:errs.append(str(e)))
            await p2.goto(U+'?bbtest');await p2.wait_for_timeout(700)
            await p2.fill('#gName','Bo');await p2.click('[data-gg="3"]');await p2.click('[data-sx="boy"]');await p2.click('#gOk');await p2.wait_for_timeout(400)
            t=(await p2.inner_text('#bq')).replace('\n',' ');print(day,'|',t)
            assert want in t,(day,t)
            if boss:
                await p2.click('#holiBtn');await p2.wait_for_timeout(300);await p2.click('#holiBtn');await p2.wait_for_timeout(600)
                w=await p2.inner_text('#wbBody');assert boss in w,(day,w[:80])
                await p2.screenshot(path=f'/tmp/ev_{day}.png')
            await c2.close()
        print('errors',errs);await b.close()
asyncio.run(main())
