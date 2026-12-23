"""Portal games (hidden): no Game Hall tile; after a normal round a flickering portal may appear (once a day, only after
10 star rounds) and asks right away whether to spend 100 coins; it stays on home for the rest of the day.
Stone Hop inside: right answers earn coins, wrong ones cost a heart, the chaser takes a heart when it catches up,
payouts match arcade.js, run 3 of the day pays half, quitting pays what was earned, and the Chinese UI works."""
import asyncio,os,json
from playwright.async_api import async_playwright
from e2e_events import play10
U=os.environ.get('BB_URL','http://localhost:5173/')
async def add_player(pg,name):
    await pg.fill('#gName',name);await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
async def coins(pg):return await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv||'{}');const k=Object.keys(a)[0];return a[k].coins}")
async def arc(pg):return await pg.evaluate("()=>{const X=window.__bb.arc();return X&&{st:X.st,ans:X.ch&&X.ch.ans,n:X.ch&&X.ch.choices.length,lock:X.lock,done:!!X.done,pay:X.pay,run:X.runIdx}}")
ROLL="()=>{const kid=JSON.parse(localStorage.mq_settings).guests[0].id,r=Math.random;Math.random=()=>0;try{window.__bb.evRoll(kid)}finally{Math.random=r}return JSON.parse(localStorage.mq_inv)[kid].ev}"
async def answer(pg,right):
    a=await arc(pg)
    for _ in range(40):
        if not a['lock']:break
        await pg.wait_for_timeout(100);a=await arc(pg)
    i=a['ans'] if right else (a['ans']+1)%a['n']
    await pg.click(f'#hopNextRow [data-stone="{i}"]');await pg.wait_for_timeout(1500 if not right else 950)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':400,'height':860});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await add_player(pg,'Ava')
        assert await pg.locator('#arcBtn').count()==0;print('no Game Hall tile')
        ev=await pg.evaluate(ROLL);print('roll before 10 star rounds:',ev.get('arc'));assert not ev.get('arc')
        # 10 star rounds and 400 coins
        await pg.evaluate("""()=>{const st=JSON.parse(localStorage.mq_settings),kid=st.guests[0].id,a=[],t=Date.now()-1e6;for(let i=0;i<10;i++)a.push({id:'r'+i,kid,date:new Date().toISOString().slice(0,10),ts:t+i,subject:'math',type:'mix',level:9,score:7,total:10});
          localStorage.mq_rounds=JSON.stringify(a);const v=JSON.parse(localStorage.mq_inv||'{}');v[kid]=Object.assign(v[kid]||{},{coins:400});delete v[kid].ev;localStorage.mq_inv=JSON.stringify(v)}""")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        assert await pg.locator('#bq .arcp').count()==0;print('no portal before it is rolled')
        # after a normal round the portal appears on the result screen and asks
        await pg.evaluate("()=>{window.__bb.EV.ARC_P=1}")
        await pg.click('#startBtn');await pg.wait_for_timeout(500)
        r=await play10(pg);await pg.wait_for_timeout(800);print('round played',r)
        ask=await pg.inner_text('#doneLoot .arcp');print('done ask:',ask.replace('\n',' | '));assert 'Spend 🪙100' in ask and 'Not now' in ask
        await pg.screenshot(path='/tmp/arc_done.png')
        await pg.click('#doneLoot [data-arcno]');await pg.wait_for_timeout(200);assert 'wait on the home screen' in await pg.inner_text('#doneLoot')
        # it waits on home today
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        home=await pg.inner_text('#bq .arcp');print('home card:',home.replace('\n',' | '));assert 'Stone Hop' in home
        await pg.screenshot(path='/tmp/arc_homecard.png')
        await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);const k=Object.keys(a)[0];a[k].coins=400;localStorage.mq_inv=JSON.stringify(a)}")
        await pg.click('#bq [data-arcgo]');await pg.wait_for_timeout(600)
        assert await coins(pg)==300;a=await arc(pg);print('run 1 started, choices',a['n'],'hearts',a['st']['hearts'],'| title',await pg.inner_text('#arcTitle'))
        await pg.screenshot(path='/tmp/arc_q.png')
        # 6 right (5-in-a-row bonus), 1 wrong
        for _ in range(6):await answer(pg,True)
        a=await arc(pg);print('after 6 right',a['st']['coins'],'coins, gap',round(a['st']['gap']));assert a['st']['coins']==6*5+5 and a['st']['correct']==6
        await answer(pg,False);a=await arc(pg);print('after a wrong: hearts',a['st']['hearts']);assert a['st']['hearts']==4
        await pg.screenshot(path='/tmp/arc_wrong.png')
        # chaser: push the gap to 0
        for _ in range(30):
            if not (await arc(pg))['lock']:break
            await pg.wait_for_timeout(100)
        await pg.evaluate("()=>{const X=window.__bb.arc();X.st.gap=.5;X.read=0}");await pg.wait_for_timeout(700)
        a=await arc(pg);print('after being caught: hearts',a['st']['hearts'],'caught',a['st']['caught']);assert a['st']['hearts']==3 and a['st']['caught']==1
        # quit pays what was earned
        await pg.wait_for_timeout(500);await pg.click('#hopX');await pg.wait_for_timeout(500)
        end=await pg.inner_text('#arcBody');print('end:',end.replace('\n',' | ')[:200]);assert '+35' in end and 'You stopped' in end
        assert await coins(pg)==335;await pg.screenshot(path='/tmp/arc_end.png')
        # run 2: escape with all right answers (shorten the track)
        await pg.click('#hopAgain');await pg.wait_for_timeout(500);assert await coins(pg)==235
        await pg.evaluate("()=>{const X=window.__bb.arc();X.st.step=27}")
        for _ in range(3):await answer(pg,True)
        await pg.wait_for_timeout(600);end=await pg.inner_text('#arcBody');print('escape:',end.replace('\n',' | ')[:160]);assert 'escaped' in end
        a=await arc(pg);assert a['pay']==3*5+30,a['pay'];assert await coins(pg)==235+45
        # run 3 pays half; payout through 5 wrong answers
        await pg.click('#hopAgain');await pg.wait_for_timeout(500);a=await arc(pg);assert a['run']==2
        for _ in range(5):await answer(pg,True)
        for _ in range(5):await answer(pg,False)
        await pg.wait_for_timeout(600);a=await arc(pg);print('run 3 (half): earned',a['st']['coins'],'paid',a['pay']);assert a['st']['hearts']==0 and a['pay']==round((25+5)*.5)
        end=await pg.inner_text('#arcBody');assert 'Out of hearts' in end and 'halved' in end
        # not enough coins
        await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);const k=Object.keys(a)[0];a[k].coins=40;localStorage.mq_inv=JSON.stringify(a)}")
        await pg.click('#hopHome');await pg.wait_for_timeout(400);txt=await pg.inner_text('#bq .arcp');print('poor:',txt.replace('\n',' | '));assert 'You need' in txt and await pg.is_disabled('#bq [data-arcgo]')
        # parent coin report and play time label
        led=await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);const k=Object.keys(a)[0];return a[k].led}");print('ledger',json.dumps(led))
        # Chinese, other subjects (the game follows the current subject)
        await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);const k=Object.keys(a)[0];a[k].coins=900;localStorage.mq_inv=JSON.stringify(a);localStorage.mq_lang=JSON.stringify('zh')}")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        t=(await pg.inner_text('#bq .arcp')).replace('\n',' ');print('zh card:',t);assert '传送门' in t and '跳石头' in t
        for sid in ['spell','geo','sci','zh']:
            await pg.evaluate("s=>{window.__bb.S.sid=s}",sid)
            await pg.click('#bq [data-arcgo]');await pg.wait_for_timeout(500)
            print(sid,'|',(await pg.inner_text('#hopQ')).replace('\n',' ')[:60],'|',(await pg.inner_text('#hopNextRow')).replace('\n',' / '))
            await answer(pg,True);await pg.click('#hopX');await pg.wait_for_timeout(400);await pg.click('#hopHome');await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/arc_zh.png')
        print('errors',errs);await b.close()
asyncio.run(main())
