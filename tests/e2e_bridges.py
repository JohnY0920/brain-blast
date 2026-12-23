"""Adventure middle bridges between neighbouring land rows: the lands a kid plays come first (so their rows are neighbours);
a star on the bridge stop opens the stop across the bridge in the same world of the next land, even a world that land has
not reached yet; the kid can walk over; beating that world's castle opens the next world; locked islands show their boss."""
import asyncio,os,json
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
KID="JSON.parse(localStorage.mq_settings).guests[0].id"
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        async def setup(r):
            await pg.evaluate(f"r=>{{const k={KID},a={{}};a[k]={{r,ts:Date.now()}};localStorage.mq_adv=JSON.stringify(a);localStorage.mq_advpos=JSON.stringify({{[k]:'math|2|4'}});const v=JSON.parse(localStorage.mq_inv||'{{}}');v[k]=Object.assign(v[k]||{{}},{{tut:3}});localStorage.mq_inv=JSON.stringify(v)}}",r)
            await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await pg.click('#advBtn');await pg.wait_for_timeout(700)
        z=[0]*12
        r={'math':{'stars':[3]*12,'c2':{'stars':[3,0,3,0,3]+[0]*7}},'geo':{'stars':[3]+[0]*11}}
        await setup(r)
        g=await pg.evaluate("()=>{const G=window.__bb.ADVG,B=window.__bb.advBrg;return{lands:window.__bb.adv.lands.slice(0,3),acc:{math:[...G.acc.math],geo:[...G.acc.geo],zh:[...G.acc.zh]},dn:B('math',2).dn,up:B('geo',2).up}}")
        print('rows',g['lands'],'| open worlds',g['acc'],'| bridge stops math w2',g['dn'],'-> geo w2',g['up']);assert g['lands']==['math','geo','zh'] and 2 in g['acc']['geo'] and g['acc']['zh']==[1]
        up=g['up'];o=await pg.evaluate(f"()=>{{const O=window.__bb.advIsOpen;return[O('geo|2|{up}'),O('geo|2|0'),O('geo|1|1')]}}")
        print('geo w2 bridge stop / start / geo w1 stop 2 open:',o);assert o==[True,False,True]
        route=await pg.evaluate(f"()=>window.__bb.advRoute('math|2|4','geo|2|{up}')");print('walk:',route);assert route and route[-1]==f'geo|2|{up}' and len(route)==2
        await pg.eval_on_selector(f'[data-node="geo|2|{up}"]','e=>e.click()');await pg.wait_for_selector('#advSheet:not([hidden])',timeout=10000)
        a=await pg.evaluate("()=>({sid:window.__bb.adv.sid,ch:window.__bb.adv.ch,pos:window.__bb.adv.pos})");print('walked over the bridge:',a);assert a['sid']=='geo' and a['ch']==2
        boss=await pg.eval_on_selector_all('.alockboss small','e=>e.map(x=>x.textContent)');print('locked islands show',len(boss),'bosses, e.g.',boss[:2]);assert len(boss)>=3
        # a star across the bridge opens the road back; beating geo w2's castle opens geo w3 although geo w1 is not done
        r['geo']['c2']={'stars':[0]*up+[2]+[0]*(10-up)+[1]}
        await setup(r)
        g=await pg.evaluate(f"()=>{{const G=window.__bb.ADVG,O=window.__bb.advIsOpen;return{{geo:[...G.acc.geo].sort(),back:O('geo|2|1')||O('geo|2|2')||O('geo|2|5'),start3:G.start['geo|3']}}}}")
        print('after geo w2 castle:',g);assert 3 in g['geo'] and g['start3'] and g['back']
        tab=await pg.inner_text('#advWorlds');print('world strip:',tab.replace('\n',' ')[:120])
        await pg.screenshot(path='/tmp/bridges.png')
        print('errors',errs);await b.close()
asyncio.run(main())
