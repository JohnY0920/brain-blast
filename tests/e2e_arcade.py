"""Portal games (hidden): no tile; after a normal round a flickering portal may appear (EV.ARC_P, at most 4 a day, one open
at a time, only after 5 things done: practice rounds, battles or adventure stops) and asks whether to jump in (free); it waits on home and closes once entered.
Plays all four games (all drawn on the canvas engine): Stone Hop (chaser), Lane Runner and Sky Gates (gates arrive, lanes, swipe/keys, hold to speed up),
Tower Defense (build, energy, leaks, questions stop after 10, win). A portal can also open after an adventure stop. A run is 10 questions with 3 hearts; checks the
reward (coins per right answer + finishing bonus + item), quitting, the daily cap, Chinese, the parent try button."""
import asyncio,os,json
from playwright.async_api import async_playwright
from e2e_events import play10
U=os.environ.get('BB_URL','http://localhost:5173/')
async def add_player(pg,name):
    await pg.fill('#gName',name);await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
KID="JSON.parse(localStorage.mq_settings).guests[0].id"
async def coins(pg):return await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].coins")
async def setcoins(pg,n):await pg.evaluate(f"n=>{{const a=JSON.parse(localStorage.mq_inv);a[{KID}].coins=n;localStorage.mq_inv=JSON.stringify(a)}}",n)
async def ev(pg):return await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].ev")
async def arc(pg):return await pg.evaluate("()=>{const X=window.__bb.arc();return X&&{game:X.game,st:X.st,ans:X.ch&&X.ch.ans,n:X.ch&&X.ch.choices.length,lock:X.lock,done:!!X.done,pay:X.pay,run:X.runIdx,lane:X.lane,f:X.f,td:X.td&&{energy:X.td.energy,towers:X.td.towers,wave:X.td.wave,mons:X.td.mons.length}}}")
async def portal(pg,game):
    """open a portal to this game today, then enter it from home"""
    await pg.evaluate(f"g=>{{const a=JSON.parse(localStorage.mq_inv),k={KID},d=new Date(),p=n=>String(n).padStart(2,'0');const e=a[k].ev&&a[k].ev.d===`${{d.getFullYear()}}-${{p(d.getMonth()+1)}}-${{p(d.getDate())}}`?a[k].ev:{{d:`${{d.getFullYear()}}-${{p(d.getMonth()+1)}}-${{p(d.getDate())}}`,portal:0,merch:0,mb:[],gift:1,an:0}};e.ao=1;e.arcG=g;a[k].ev=e;localStorage.mq_inv=JSON.stringify(a)}}",game)
    await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
    await pg.click('#bq [data-arcgo]');await pg.wait_for_timeout(500)
async def unlocked(pg):
    for _ in range(40):
        a=await arc(pg)
        if a and not a['lock']:return a
        await pg.wait_for_timeout(100)
    return await arc(pg)
async def answer(pg,right):
    a=await unlocked(pg);i=a['ans'] if right else (a['ans']+1)%a['n']
    # canvas games (hop, run, fly) have no answer buttons: call the game's pick (what a tap on a stone/gate does)
    await pg.evaluate("i=>{const b=document.querySelector(`#arcBody [data-pick='${i}']`);if(b)b.click();else window.__bb.arc().G.pick(i)}",i);await pg.wait_for_timeout(1500 if not right else 1000)
async def build(pg,i):
    await pg.evaluate('i=>window.__bb.arc().G.build(i)',i)
async def home(pg):
    await pg.click('#arcHome');await pg.wait_for_timeout(300)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':400,'height':860});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await add_player(pg,'Ava')
        assert await pg.locator('#arcBtn').count()==0;print('no tile on home')
        r=await pg.evaluate(f"()=>{{const k={KID},r=Math.random;Math.random=()=>0;try{{window.__bb.evRoll(k)}}finally{{Math.random=r}}return JSON.parse(localStorage.mq_inv)[k].ev.ao}}");print('roll before 5 things done:',r);assert not r
        await pg.evaluate("""()=>{const st=JSON.parse(localStorage.mq_settings),kid=st.guests[0].id,a=[],t=Date.now()-1e6;for(let i=0;i<10;i++)a.push({id:'r'+i,kid,date:new Date().toISOString().slice(0,10),ts:t+i,subject:'math',type:'mix',level:9,score:7,total:10});
          localStorage.mq_rounds=JSON.stringify(a);const v=JSON.parse(localStorage.mq_inv||'{}');v[kid]=Object.assign(v[kid]||{},{coins:400});delete v[kid].ev;localStorage.mq_inv=JSON.stringify(v)}""")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        assert await pg.locator('#bq .arcp').count()==0
        # a real round with the chance forced to 1: the result screen asks
        await pg.evaluate("()=>{window.__bb.EV.ARC_P=1}");await pg.click('#startBtn');await pg.wait_for_timeout(500)
        await play10(pg);await pg.wait_for_timeout(800)
        ask=await pg.inner_text('#doneLoot .arcp');print('done ask:',ask.replace('\n',' | '));assert 'Jump in' in ask and 'Not now' in ask
        await pg.click('#doneLoot [data-arcno]');await pg.wait_for_timeout(200);assert 'wait on the home screen' in await pg.inner_text('#doneLoot')
        e=await ev(pg);print('portal state',{k:e.get(k) for k in ('ao','an','arcG')});assert e['ao']==1 and e['an']==1
        # only one open at a time; at most 4 a day
        await pg.evaluate(f"()=>{{const k={KID};window.__bb.EV.ARC_P=1;window.__bb.evRoll(k)}}");e=await ev(pg);assert e['an']==1
        # ---- Stone Hop
        await setcoins(pg,400);await portal(pg,'hop');assert await coins(pg)==400
        e=await ev(pg);assert e['ao']==0;print('entered: portal closed')
        a=await arc(pg);print('hop: choices',a['n'],'hearts',a['st']['hearts'],'|',await pg.inner_text('#arcTitle'))
        await pg.screenshot(path='/tmp/arc_hop.png')
        for _ in range(6):await answer(pg,True)
        a=await arc(pg);assert a['st']['correct']==6 and a['st']['n']==6,a['st']
        await answer(pg,False);a=await arc(pg);assert a['st']['hearts']==2
        await unlocked(pg);await pg.evaluate("()=>{const X=window.__bb.arc();X.st.gap=.5;X.read=0}");await pg.wait_for_timeout(700)
        a=await arc(pg);print('hop caught: hearts',a['st']['hearts']);assert a['st']['hearts']==1 and a['st']['caught']==1
        await pg.wait_for_timeout(400);await pg.click('#arcX');await pg.wait_for_timeout(500)
        end=await pg.inner_text('#arcBody');print('hop end:',end.replace('\n',' | ')[:150]);assert 'You stopped' in end and 'portal has closed' in end and 'Finish the run' in end
        assert await coins(pg)==406;await home(pg)
        assert await pg.locator('#bq .arcp').count()==0;print('home: no portal after the run')
        # ---- Lane Runner
        await portal(pg,'run');await pg.screenshot(path='/tmp/arc_run.png')
        await answer(pg,True);a=await arc(pg);print('run: 1 right');assert a['st']['correct']==1
        # swipe/keys change lanes; the gate arrives and the current lane counts
        a=await unlocked(pg);want=a['ans']
        while (await arc(pg))['lane']!=want:
            await pg.keyboard.press('ArrowLeft' if (await arc(pg))['lane']>want else 'ArrowRight');await pg.wait_for_timeout(100)
        await pg.evaluate("()=>{window.__bb.arc().f=.97}");await pg.wait_for_timeout(1200)
        a=await arc(pg);print('run: lane',want,'arrived ->',a['st']['correct'],'right');assert a['st']['correct']==2
        await answer(pg,False);a=await arc(pg);assert a['st']['hearts']==2
        # hold to speed up: right mouse button, or a long press on the scene (not on a gate)
        await unlocked(pg);bx=await pg.locator('#arcScene').bounding_box();await pg.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']-12)
        f0=(await arc(pg))['f'];await pg.mouse.down(button='right');await pg.wait_for_timeout(300)
        b1=await pg.evaluate("()=>window.__bb.arc().boost");fast=await pg.evaluate("()=>document.querySelector('#arcScene').classList.contains('fast')");await pg.mouse.up(button='right');await pg.wait_for_timeout(150)
        b2=await pg.evaluate("()=>window.__bb.arc().boost");print('right button: boost',b1,'fast look',fast,'-> released',b2);assert b1 and fast and not b2
        await pg.evaluate("()=>{window.__bb.arc().f=0}");await pg.mouse.down();await pg.wait_for_timeout(600);held=await pg.evaluate("()=>window.__bb.arc().boost");await pg.wait_for_timeout(400);f1=(await arc(pg))['f'];await pg.mouse.up()
        # without boost 1 s moves the gates about 0.11 of the way (8.6 s to arrive); with it about 0.27
        print('long press 1 s: boost',held,'gates moved',round(f1,2),'of the way');assert held and f1>0.17
        c0=await coins(pg);await unlocked(pg);await pg.evaluate("()=>{window.__bb.arc().st.n=9}");await answer(pg,True);await pg.wait_for_timeout(800)
        end=await pg.inner_text('#arcBody');print('run end:',end.replace('\n',' | ')[:160]);assert 'made it' in end and '10/10 questions' in end
        c1=await coins(pg);inv=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].items||{{}}");print('finish reward: coins',c1-c0,'items',inv);assert c1-c0==13 and sum(inv.values())>=1;await home(pg)
        # ---- Sky Gates (run 1 of the day for this game)
        await portal(pg,'fly');await pg.screenshot(path='/tmp/arc_fly.png')
        a=await unlocked(pg);want=a['ans']
        while (await arc(pg))['lane']!=want:
            await pg.keyboard.press('ArrowUp' if (await arc(pg))['lane']>want else 'ArrowDown');await pg.wait_for_timeout(100)
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(1000);a=await arc(pg);print('fly: Enter on the right lane ->',a['st']['correct']);assert a['st']['correct']==1
        await answer(pg,True);a=await arc(pg);assert a['st']['correct']==2
        c0=await coins(pg);await pg.click('#arcX');await pg.wait_for_timeout(400);assert await coins(pg)-c0==2;await home(pg)
        # ---- Tower Defense
        await portal(pg,'tower');await pg.screenshot(path='/tmp/arc_tower.png')
        a=await arc(pg);print('tower start: energy',a['td']['energy']);assert a['td']['energy']==3
        await build(pg,1);await pg.wait_for_timeout(200);a=await arc(pg);assert a['td']['towers'][1]==1 and a['td']['energy']==1
        await answer(pg,True);a=await arc(pg);assert a['td']['energy']==2;await build(pg,1);await pg.wait_for_timeout(200);assert (await arc(pg))['td']['towers'][1]==1
        await answer(pg,False);a=await arc(pg);assert a['st']['hearts']==2
        await pg.evaluate("()=>{window.__bb.arc().td.energy=9}");await build(pg,0);await build(pg,2);await build(pg,3)
        await pg.wait_for_timeout(6000);a=await arc(pg);print('tower after 6 s:',a['td'],'hearts',a['st']['hearts'])
        await pg.screenshot(path='/tmp/arc_tower2.png')
        await pg.evaluate("()=>{const X=window.__bb.arc();X.td.mons.push({id:99,x:99.5,hp:50,max:50,w:0})}");await pg.wait_for_timeout(500)
        a=await arc(pg);print('tower leak: hearts',a['st']['hearts']);assert a['st']['hearts']<=1 or a['st']['over']
        if not a['st']['over']:
            await unlocked(pg);await pg.evaluate("()=>{const X=window.__bb.arc();X.st.n=9;X.st.hearts=3}");await answer(pg,True)
            q=await pg.inner_text('#arcQ');print('after 10 questions:',q[:40]);assert 'All questions done' in q and await pg.locator('#tdAns [data-pick]').count()==0
        await pg.evaluate("()=>{const X=window.__bb.arc();X.td.wave=99;X.td.mons=[]}");await pg.wait_for_timeout(1200)
        end=await pg.inner_text('#arcBody');print('tower end:',end.replace('\n',' | ')[:120]);assert 'saved the castle' in end;await home(pg)
        await pg.evaluate(f"()=>{{const a=JSON.parse(localStorage.mq_inv),k={KID};a[k].ev.ao=0;a[k].ev.an=4;localStorage.mq_inv=JSON.stringify(a)}}")
        await pg.evaluate(f"()=>{{window.__bb.EV.ARC_P=1;window.__bb.evRoll({KID})}}");e=await ev(pg);print('after 4 portals today: open',e['ao']);assert e['ao']==0
        led=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}].led");print('ledger',json.dumps(led))
        # Chinese and other subjects
        await setcoins(pg,900);await pg.evaluate("()=>{localStorage.mq_lang=JSON.stringify('zh')}")
        for g,sid in [('run','spell'),('fly','geo'),('tower','sci'),('hop','zh')]:
            await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);await pg.evaluate("s=>{window.__bb.S.sid=s}",sid)
            await pg.evaluate(f"g=>{{const a=JSON.parse(localStorage.mq_inv),k={KID};a[k].ev.ao=1;a[k].ev.arcG=g;localStorage.mq_inv=JSON.stringify(a)}}",g)
            await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);await pg.evaluate("s=>{window.__bb.S.sid=s}",sid)
            card=(await pg.inner_text('#bq .arcp')).replace('\n',' ');await pg.click('#bq [data-arcgo]');await pg.wait_for_timeout(500)
            print(g,sid,'|',card[:40],'|',(await pg.inner_text('#arcQ')).replace('\n',' ')[:50],'|',(await pg.evaluate('()=>window.__bb.arc().ch.choices[0]'))[:20])
            await answer(pg,True);await pg.click('#arcX');await pg.wait_for_timeout(300)
            if g=='tower':await pg.screenshot(path='/tmp/arc_zh.png')
            await home(pg)
        # parents can open one from the parent area (behind the PIN); no link a kid could find
        await pg.evaluate(f"()=>{{const a=JSON.parse(localStorage.mq_inv),k={KID};a[k].ev.ao=0;localStorage.mq_inv=JSON.stringify(a)}}")
        await pg.goto(U+'?bbtest&portal=fly');await pg.wait_for_timeout(800);assert await pg.locator('#bq .arcp').count()==0;print('a ?portal= link does nothing')
        await pg.evaluate("()=>{const b=document.querySelector('#parBtn,[data-parent],#parentBtn');b&&b.click()}");await pg.wait_for_timeout(300)
        if await pg.locator('#parPin').count():
            for _ in range(2):
                await pg.fill('#parPin','1234');await pg.click('#parGo');await pg.wait_for_timeout(300)
        await pg.click('[data-ptab="settings"]');await pg.click('[data-ptry="fly"]');await pg.wait_for_timeout(500)
        t=await pg.inner_text('#bq .arcp');print('parent try:',t.replace('\n',' ')[:60]);assert '穿越天门' in t
        # after an adventure stop (EV.ARC_P2): the card shows on the result screen and opens the game
        await pg.evaluate(f"()=>{{const a=JSON.parse(localStorage.mq_inv),k={KID};a[k].ev={{}};localStorage.mq_inv=JSON.stringify(a)}}")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700)
        await pg.evaluate("()=>{window.__bb.EV.ARC_P2=1;window.__bb.advFinish({sid:'math',i:0,kind:'fight',ch:1},{win:true,hp:10,max:10,correct:5})}");await pg.wait_for_timeout(400)
        t=await pg.inner_text('#bRes .arcp');print('after an adventure stop:',t.replace('\n',' ')[:60]);assert 'flickering portal' in t or '传送门' in t
        await pg.click('#bRes [data-arcgo]');await pg.wait_for_timeout(600);assert await pg.locator('#arcGame').count()==1;print('jumped in from the adventure result')
        print('errors',errs);await b.close()
asyncio.run(main())
