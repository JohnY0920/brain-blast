"""Adventure island layouts: every land and world gets one of several layouts (advLay), each a connected road map from
stop 1 to the castle with no pads on top of each other; star gates open treasure roads only with 3 stars; mini bosses
start a harder battle; the treasure vault pays coins and 2 items."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        rep=await pg.evaluate("""()=>{const L=window.__bb.advLay,lands=['math','zh','spell','fr','jp','sci','geo','biz','theory','ear','sight','piano'],out={names:[],bad:[]};
          const seen=new Set();
          for(const s of lands)for(let w=1;w<=4;w++){const y=L(s,w);seen.add(y.name+(y.mir?'~':''));if(w===1)out.names.push(y.name+(y.mir?'~':''));
            if(y.N.length!==12||y.N[0]==='boss'||y.N[11]!=='boss')out.bad.push(s+w+' kinds');
            const reach=new Set([0]);let grow=true;while(grow){grow=false;for(const [a,b] of y.E){if(reach.has(a)&&!reach.has(b)){reach.add(b);grow=true}}}
            if(reach.size!==12)out.bad.push(s+w+' unreachable '+[...Array(12).keys()].filter(i=>!reach.has(i)));
            for(let i=0;i<12;i++)for(let j=i+1;j<12;j++){const [x1,y1]=y.P[i],[x2,y2]=y.P[j],d=Math.hypot((y1-y2)*.95,(x1-x2)*1.2);if(d<110)out.bad.push(s+w+` pads ${i},${j} ${d|0}`)}
            for(const e of y.E)if(e[2]&&['chest','shop','treasure'].includes(y.N[e[0]]))out.bad.push(s+w+' gate from '+y.N[e[0]]);
            if(!y.N.includes('mini'))out.bad.push(s+w+' no mini');}
          out.kinds=seen.size;return out}""")
        print('world 1 layouts by land:',rep['names'],'| distinct layouts',rep['kinds']);print('problems',rep['bad'])
        assert not rep['bad'] and rep['kinds']>=10 and all(rep['names'][i]!=rep['names'][i+1] for i in range(len(rep['names'])-1))
        # star gate: zh world 1 is the Ladder, road 7 -> 9 (0-based 6 -> 8) needs 3 stars on stop 7
        g=await pg.evaluate("""()=>{const L=window.__bb.advLay('zh',1),O=window.__bb.advOpen,r=s=>({stars:s});const base=[3,3,3,3,3,3,0,0,0,0,0,0];
          return [L.N[8],O(r(base),8,L),O(r(base.map((v,i)=>i===6?2:v)),8,L),O(r(base.map((v,i)=>i===6?3:v)),8,L)]}""")
        print('treasure kind / open with 0,2,3 stars on the gate stop:',g);assert g==['treasure',False,False,True]
        kid=await pg.evaluate("()=>JSON.parse(localStorage.mq_settings).guests[0].id")
        await pg.evaluate("kid=>{const a={};a[kid]={r:{zh:{stars:[3,3,3,3,0,3,3,0,0,0,0,0]}},ts:Date.now()};localStorage.mq_adv=JSON.stringify(a);const v=JSON.parse(localStorage.mq_inv||'{}');v[kid]=Object.assign(v[kid]||{},{tut:3,coins:0});localStorage.mq_inv=JSON.stringify(v)}",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800);await pg.click('#advBtn');await pg.wait_for_timeout(600)
        await pg.eval_on_selector('[data-areg="zh"]','e=>e.click()');await pg.wait_for_timeout(400)
        gates=await pg.eval_on_selector_all('.agate','e=>e.map(x=>x.textContent)');print('gate signs on the map:',gates[:4]);assert any('★★★' in t for t in gates)
        # treasure vault
        await pg.eval_on_selector('[data-node="zh|1|8"]','e=>e.click()');await pg.wait_for_selector('#advSheet:not([hidden])',timeout=8000)
        sheet=await pg.inner_text('#advBody');print('vault sheet:',sheet.replace('\n',' ')[:90]);assert 'Treasure vault' in sheet
        await pg.click('#advGo');await pg.wait_for_timeout(500)
        inv=await pg.evaluate("kid=>JSON.parse(localStorage.mq_inv)[kid]",kid);n=sum(inv.get('items',{}).values());print('after the vault: coins',inv['coins'],'items',n);assert inv['coins']>=45 and n>=2
        # mini boss: harder battle
        await pg.eval_on_selector('[data-node="zh|1|4"]','e=>e.click()');await pg.wait_for_selector('#advSheet:not([hidden])',timeout=8000)
        sheet=await pg.inner_text('#advBody');print('mini sheet:',sheet.replace('\n',' ')[:60]);assert 'Mini boss' in sheet
        await pg.click('#advGo');await pg.wait_for_timeout(600)
        st=await pg.evaluate("()=>({adv:window.__bb.S.bt&&window.__bb.S.bt.adv&&window.__bb.S.bt.adv.kind||window.__bb.S.adv&&window.__bb.S.adv.kind,lv:window.__bb.S.bLv})");print('mini battle',st);assert st['adv']=='mini'
        print('errors',errs);await b.close()
asyncio.run(main())
