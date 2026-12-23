"""Adventure badges and Hoot's pick of the day: badge steps are counted from the map (castles, mini bosses, vaults,
bridges, stars, lands), a new step pays coins once and shows a banner, the badge sheet shows progress; the daily pick is
the played land with the most mistakes due, its Go button moves there, and the first stop cleared there today pays
double coins; the map opens quickly and builds the far islands after the first paint."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
KID="JSON.parse(localStorage.mq_settings).guests[0].id"
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        # math world 1 done (castle + mini boss on stop 8), a geo round played and two geo mistakes due
        await pg.evaluate(f"""()=>{{const k={KID},a={{}};a[k]={{r:{{math:{{stars:Array(12).fill(3)}}}},ts:Date.now()}};localStorage.mq_adv=JSON.stringify(a);
          const v=JSON.parse(localStorage.mq_inv||'{{}}');v[k]=Object.assign(v[k]||{{}},{{tut:3,coins:0}});localStorage.mq_inv=JSON.stringify(v);
          const rr=JSON.parse(localStorage.mq_rounds||'[]');rr.push({{id:'t1',kid:k,date:'2026-12-01',ts:Date.now()-1e6,subject:'geo',type:'',level:3,score:8,total:10}},{{id:'t2',kid:k,date:'2026-12-01',ts:Date.now()-1e6,subject:'math',type:'mul',level:3,score:8,total:10}});localStorage.mq_rounds=JSON.stringify(rr);
          const w={{}};w[k]={{ts:Date.now(),list:[{{sid:'geo',lv:3,q:{{q:'Capital of Peru?',ans:'Lima'}},ts:1,n:0,due:1,x:1}},{{sid:'geo',lv:3,q:{{q:'Capital of Chile?',ans:'Santiago'}},ts:1,n:0,due:1,x:1}}]}};localStorage.mq_wrong=JSON.stringify(w)}}""")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await pg.click('#advBtn');await pg.wait_for_timeout(1500)
        print("errs so far",errs);inv=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}]");print('badges seen',inv.get('bdg'),'coins',inv['coins'])
        assert inv['bdg']['castle']==1 and inv['bdg']['mini']==1 and inv['bdg']['bridge']==1 and inv['bdg']['stars']==0 and inv['coins']==60
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await pg.click('#advBtn');await pg.wait_for_timeout(1200)
        assert (await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].coins"))==60;print('no second payout')
        await pg.click('[data-abadge]');await pg.wait_for_selector('#advSheet:not([hidden])');t=await pg.inner_text('#advBody');print('sheet:',t.replace('\n',' | ')[:200]);assert 'Castle Breaker' in t and 'Bronze' in t and 'Next: 5' in t
        await pg.click('#advNo')
        talk=await pg.inner_text('#advTalk');print('pick:',talk.split('\n')[-2:]);assert 'Globe' in talk or 'pick today' in talk
        rt=(await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].rt"));print('route',rt);assert rt['sid']=='geo'
        await pg.click('[data-aroute]');await pg.wait_for_timeout(500);a=await pg.evaluate("()=>window.__bb.adv.sid");print('Go -> land',a);assert a=='geo'
        # first stop cleared in geo today pays double; the next one does not
        c0=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].coins")
        await pg.evaluate("()=>window.__bb.advFinish({sid:'geo',i:0,kind:'fight',ch:1},{win:true,hp:10,max:10,correct:5})");await pg.wait_for_timeout(300)
        c1=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].coins");res=await pg.inner_text('#bRes');print('first geo stop coins',c1-c0,'|',res.replace('\n',' ')[:90]);assert c1-c0==24 and 'double' in res
        await pg.evaluate("()=>window.__bb.advFinish({sid:'geo',i:1,kind:'puzzle',ch:1},{right:5,correct:5})");await pg.wait_for_timeout(300)
        c2=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].coins");print('second stop coins',c2-c1);assert c2-c1==10
        # big map: few elements at first paint, the rest built after
        await pg.evaluate(f"()=>{{const k={KID},a=JSON.parse(localStorage.mq_adv);for(const s of ['zh','spell','fr','jp','sci','geo','biz']){{const o={{stars:Array(12).fill(3)}};for(let c=2;c<=5;c++)o['c'+c]={{stars:Array(12).fill(3)}};a[k].r[s]=o}}localStorage.mq_adv=JSON.stringify(a)}}")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);await pg.click('#advBtn')
        n0=await pg.evaluate("()=>document.querySelectorAll('#advMap .apadw').length");await pg.wait_for_function("()=>window.__bb.adv.built",timeout=15000)
        n1=await pg.evaluate("()=>document.querySelectorAll('#advMap .apadw').length");print('stops at first paint',n0,'-> after build',n1);assert n0<n1
        print('errors',errs);await b.close()
asyncio.run(main())
