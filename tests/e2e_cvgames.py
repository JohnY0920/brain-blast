"""Canvas portal games (src/canvas.js engine): each game opens from a portal, draws on its canvas, takes 10 answers
(one wrong), shows the right reaction, and ends with the finishing reward; a run with 3 wrong answers ends early.
BB_CV limits the games (comma list)."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
GAMES=os.environ.get('BB_CV','kart,space,fruit,brick,rhythm,stack').split(',')
KID="JSON.parse(localStorage.mq_settings).guests[0].id"
async def open_game(pg,g):
    await pg.evaluate(f"g=>{{const a=JSON.parse(localStorage.mq_inv||'{{}}'),k={KID};a[k]=a[k]||{{}};a[k].tut=3;a[k].coins=0;a[k].items={{}};const d=new Date(),p=n=>String(n).padStart(2,'0'),t=`${{d.getFullYear()}}-${{p(d.getMonth()+1)}}-${{p(d.getDate())}}`;a[k].ev={{d:t,ao:1,an:1,arcG:g,tst:1}};localStorage.mq_inv=JSON.stringify(a)}}",g)
    await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);await pg.click('#bq [data-arcgo]');await pg.wait_for_timeout(1200)
async def answer(pg,right):
    for _ in range(60):
        st=await pg.evaluate("()=>{const X=window.__bb.arc();return X?{lock:X.lock,q:!!X.q,over:X.st.over}:null}")
        if st and (st['over'] or (st['q'] and not st['lock'])):break
        await pg.wait_for_timeout(100)
    if st['over']:return False
    await pg.evaluate(f"()=>{{const X=window.__bb.arc();X.G.pick({'X.ch.ans' if right else '(X.ch.ans+1)%3'})}}")
    if right and await pg.evaluate("()=>!!window.__bb.arc().G.drop"):
        await pg.wait_for_timeout(300);await pg.evaluate("()=>{const X=window.__bb.arc();if(X.stk&&X.stk.cur)X.stk.cur.x=X.G.top().x+2;X.G.drop()}")
    return True
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':400,'height':860});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        for g in GAMES:
            await open_game(pg,g)
            ink=await pg.evaluate("()=>{const c=document.querySelector('#arcScene canvas');if(!c)return -1;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=400)if(d[i]+d[i+1]+d[i+2]>30)n++;return n}")
            print(g,'canvas drawn, lit samples:',ink);assert ink>100
            # a real tap or swipe on the right object answers it
            obj={'space':"X.sp.en[X.ch.ans]",'fruit':"X.fs.fr[X.ch.ans]",'brick':"X.bb.caps[X.ch.ans]",'rhythm':"({x:[80,200,320][X.ch.ans],y:X.rh.notes[X.ch.ans].y})"}.get(g)
            if obj:
                pos=None
                for _ in range(40):
                    pos=await pg.evaluate(f"()=>{{const X=window.__bb.arc();if(!X||!X.q||X.lock)return null;const o={obj},c=document.querySelector('#arcScene canvas').getBoundingClientRect(),W=X.V.W,H=X.V.H;if(o.y<40||o.y>H-40)return null;return[c.left+o.x*c.width/W,c.top+o.y*c.height/H]}}")
                    if pos:break
                    await pg.wait_for_timeout(100)
                assert pos,'object never on screen'
                if g=='fruit':
                    await pg.mouse.move(pos[0]-50,pos[1]+20);await pg.mouse.down();await pg.mouse.move(pos[0],pos[1],steps=4);await pg.mouse.move(pos[0]+50,pos[1]-20,steps=4);await pg.mouse.up()
                else:await pg.mouse.click(pos[0],pos[1])
                await pg.wait_for_timeout(150);st=await pg.evaluate("()=>window.__bb.arc().st.correct");print(g,'answered by',('swipe' if g=='fruit' else 'tap'),'-> right answers',st);assert st==1
            for i in range(1 if obj else 0,10):
                ok=await answer(pg,i!=3)
                if not ok:break
                await pg.wait_for_timeout(150)
                if i==3:
                    h=await pg.evaluate("()=>window.__bb.arc().st.hearts");assert h==2,h
            await pg.wait_for_selector('#arcBody .hopend',timeout=20000)
            end=await pg.inner_text('#arcBody');inv=await pg.evaluate(f"()=>JSON.parse(localStorage.mq_inv)[{KID}]")
            print(g,'end:',end.replace('\n',' | ')[:150],'| coins',inv['coins']);assert '9 right' in end and inv['coins']==19 and (g!='stack' or '9 floors' in end) and sum(inv.get('items',{}).values())>=1
            # 3 wrong answers end the run early
            await open_game(pg,g)
            for i in range(3):await answer(pg,False);await pg.wait_for_timeout(200)
            await pg.wait_for_selector('#arcBody .hopend',timeout=20000);end=await pg.inner_text('#arcBody');print(g,'3 wrong: out of hearts' if 'Out of hearts' in end else end[:60]);assert 'Out of hearts' in end
        print('errors',errs);await b.close()
asyncio.run(main())
