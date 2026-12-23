"""Family board and buddy forms: the Scores page ranks the players by right answers this week (2+ players); a buddy's look
changes at levels 4, 7 and 10 (Pro, Super, Legend) everywhere it is drawn, the buddy book names the form, and the
level-up message says when it evolves."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.click('#addGuest');await pg.fill('#gName','Ben');await pg.click('[data-gg="5"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.evaluate("""()=>{const g=JSON.parse(localStorage.mq_settings).guests,[a,b]=g.map(x=>x.id),d=new Date(),p=n=>String(n).padStart(2,'0'),t=`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
          const rr=JSON.parse(localStorage.mq_rounds||'[]');rr.push({id:'r1',kid:a,date:t,ts:Date.now(),subject:'math',type:'mul',level:3,score:7,total:10},{id:'r2',kid:b,date:t,ts:Date.now(),subject:'math',type:'mul',level:3,score:9,total:10},{id:'r3',kid:b,date:t,ts:Date.now(),subject:'spell',type:'',level:3,score:8,total:10},{id:'r0',kid:a,date:'2020-01-01',ts:1,subject:'math',type:'mul',level:3,score:10,total:10});localStorage.mq_rounds=JSON.stringify(rr)}""")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await pg.click('#navHist');await pg.wait_for_timeout(500)
        t=await pg.inner_text('#famBoard');print('board:',t.replace('\n',' | ')[:200]);assert t.index('Ben')<t.index('Ava') and '17 right' in t and '7 right' in t and 'Leading: Ben' in t
        await pg.screenshot(path='/tmp/fam.png')
        # forms at Lv 1, 4, 7, 10 (XP 0, 140, 910, 2850)
        r=await pg.evaluate("""()=>{const k=JSON.parse(localStorage.mq_settings).guests[0],B=window.__bb,pet=B.petOf(k),out=[];
          for(const xp of [0,140,910,2850]){const v=JSON.parse(localStorage.mq_inv||'{}');v[k.id]=v[k.id]||{coins:0,items:{}};v[k.id].xp=Object.assign({},v[k.id].xp,{[pet]:xp});localStorage.mq_inv=JSON.stringify(v);
            const h=B.kidSvg(k);out.push([(h.match(/evo(\\d)/)||[0,0])[1]*1,h.includes('#fcc419')])}return out}""")
        print('forms (class, crown) at Lv 1/4/7/10:',r);assert r==[[0,False],[1,False],[2,False],[3,True]]
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);n=await pg.locator('svg.evo3').count();print('legend buddies drawn on home:',n);assert n>=1
        await pg.screenshot(path='/tmp/evo.png')
        print('errors',errs);await b.close()
asyncio.run(main())
