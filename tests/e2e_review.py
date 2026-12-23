"""Spaced review of mistakes: a wrong answer is saved and comes back 1 day later, then 3 and 7 days after each
right answer; 3 right answers master it (counted per subject); missing it again starts over and counts the misses; only
due mistakes go into rounds; the parent report lists mistakes per subject and the ones missed most."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':420,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        r=await pg.evaluate("""()=>{const R=window.__bb.rev,k=JSON.parse(localStorage.mq_settings).guests[0].id,q={q:'7 × 8',ans:56},q2={q:'6 × 7',ans:42};
          R.wrongAdd(k,'math',3,q);R.wrongAdd(k,'math',3,q2);R.wrongAdd(k,'math',3,q2);const w=R.wrongs(k),e=w.find(x=>x.q.q==='7 × 8'),e2=w.find(x=>x.q.q==='6 × 7');
          const pool=()=>Array.from({length:10},(_,i)=>({q:'p'+i,ans:i}));const inj0=R.revInject(k,'math',pool()).filter(x=>x.rev).length;
          const a=R.all();a[k].list.forEach(x=>x.due=Date.now()-1000);localStorage.mq_wrong=JSON.stringify(a);const inj1=R.revInject(k,'math',pool()).filter(x=>x.rev).length;
          const h1=R.wrongHit(k,q),h2=R.wrongHit(k,q),due2=R.wrongs(k).find(x=>x.q.q==='7 × 8').due,h3=R.wrongHit(k,q);
          return{soon:Math.round((e.due-Date.now())/864e5),x2:e2.x,inj0,inj1,h1,h2,days2:Math.round((due2-Date.now())/864e5),h3,left:R.wrongs(k).length,m:R.all()[k].m}}""")
        print(r)
        assert r['soon']==1 and r['x2']==2 and r['inj0']==0 and r['inj1']==2
        assert r['h1']=={'n':1,'done':False,'days':3} and r['h2']['days']==7 and r['days2']==7 and r['h3']['done'] and r['left']==1 and r['m']=={'math':1}
        await pg.click('#setBtn');await pg.wait_for_timeout(200);await pg.click('#parentBtn');await pg.wait_for_timeout(200)
        for _ in range(2):
            await pg.fill('#parPin','1234');await pg.click('#parGo');await pg.wait_for_timeout(250)
        t=await pg.inner_text('#parBody');i=t.find('Mistakes to review');print('report:',t[i:i+220].replace('\n',' | '));assert '1 to review' in t and '1 mastered' in t and '6 × 7' in t and '2× wrong' in t
        print('errors',errs);await b.close()
asyncio.run(main())
