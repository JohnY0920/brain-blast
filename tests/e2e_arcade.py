"""Game Hall: the tile is locked until 10 star rounds, Stone Hop costs 100 coins, right answers earn coins,
wrong ones cost a heart, the chaser takes a heart when it catches up, payouts match arcade.js, run 3 of the
day pays half, quitting pays what was earned, and the Chinese UI works."""
import asyncio,os,json
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def add_player(pg,name):
    await pg.fill('#gName',name);await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
async def coins(pg):return await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv||'{}');const k=Object.keys(a)[0];return a[k].coins}")
async def arc(pg):return await pg.evaluate("()=>{const X=window.__bb.arc();return X&&{st:X.st,ans:X.ch&&X.ch.ans,n:X.ch&&X.ch.choices.length,lock:X.lock,done:!!X.done,pay:X.pay,run:X.runIdx}}")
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
        sub=await pg.inner_text('#arcSub');print('locked tile:',sub);assert 'Opens after 10' in sub
        await pg.screenshot(path='/tmp/arc_home.png')
        # 10 star rounds and 400 coins
        await pg.evaluate("""()=>{const st=JSON.parse(localStorage.mq_settings),kid=st.guests[0].id,a=[],t=Date.now()-1e6;for(let i=0;i<10;i++)a.push({id:'r'+i,kid,date:new Date().toISOString().slice(0,10),ts:t+i,subject:'math',type:'mix',level:9,score:7,total:10});
          localStorage.mq_rounds=JSON.stringify(a);const v=JSON.parse(localStorage.mq_inv||'{}');v[kid]=Object.assign(v[kid]||{},{coins:400});localStorage.mq_inv=JSON.stringify(v)}""")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        sub=await pg.inner_text('#arcSub');print('open tile:',sub);assert 'Stone Hop' in sub
        await pg.click('#arcBtn');await pg.wait_for_timeout(400);await pg.screenshot(path='/tmp/arc_hall.png')
        hall=await pg.inner_text('#arcBody');assert 'Full rewards: 2 more today' in hall and 'Coming soon' in hall
        await pg.click('[data-asid="math"]');await pg.click('#arcPlay');await pg.wait_for_timeout(600)
        assert await coins(pg)==300;a=await arc(pg);print('run 1 started, choices',a['n'],'hearts',a['st']['hearts'])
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
        await pg.click('#hopHall');await pg.wait_for_timeout(300);txt=await pg.inner_text('#arcPlay');print('poor:',txt);assert 'Need 100' in txt and await pg.is_disabled('#arcPlay')
        # parent coin report and play time label
        led=await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);const k=Object.keys(a)[0];return a[k].led}");print('ledger',json.dumps(led))
        # Chinese, other subjects
        await pg.evaluate("()=>{const a=JSON.parse(localStorage.mq_inv);const k=Object.keys(a)[0];a[k].coins=500;localStorage.mq_inv=JSON.stringify(a);localStorage.mq_lang=JSON.stringify('zh')}")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        t=(await pg.inner_text('#arcBtn')).replace('\n',' ');print('zh tile:',t);assert '游戏厅' in t and '跳石头' in t
        await pg.click('#arcBtn');await pg.wait_for_timeout(300)
        for sid in ['spell','geo','sci','zh']:
            if await pg.locator(f'[data-asid="{sid}"]').count()==0:continue
            await pg.click(f'[data-asid="{sid}"]');await pg.click('#arcPlay');await pg.wait_for_timeout(500)
            print(sid,'|',(await pg.inner_text('#hopQ')).replace('\n',' ')[:60],'|',(await pg.inner_text('#hopNextRow')).replace('\n',' / '))
            await answer(pg,True);await pg.click('#hopX');await pg.wait_for_timeout(400);await pg.click('#hopHall');await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/arc_zh.png')
        print('errors',errs);await b.close()
asyncio.run(main())
