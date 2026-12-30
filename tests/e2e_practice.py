"""Piano practice check-in and RCM exam boss: hidden until a parent switches it on for a player, minutes 45-120 with the
goal starred, coins and a streak, the exam boss loses a heart after a training round of 6+, and the parent report shows
the week. Run against BB_URL."""
import asyncio, os
from playwright.async_api import async_playwright
U = os.environ.get('BB_URL', 'http://localhost:5173/')

async def clear(pg):
    for _ in range(4):
        if await pg.is_visible('#reveal'): await pg.click('#rvOk'); await pg.wait_for_timeout(400)
        else: break

async def main():
    async with async_playwright() as p:
        exe = os.environ.get('CHROME_PATH')
        b = await p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 820, 'height': 1100})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + '?bbtest'); await pg.wait_for_timeout(900)
        await pg.fill('#gName', 'Jasper'); await pg.click('[data-gg="4"]'); await pg.click('#gOk'); await pg.wait_for_timeout(300)
        await pg.click('.kid >> nth=0'); await pg.wait_for_timeout(300)
        assert await pg.locator('#pracBox .prac').count() == 0, 'hidden until switched on'
        # parent switches it on, goal 60, exam in 20 days at RCM 7
        await pg.click('#navPar'); await pg.wait_for_timeout(200)
        await pg.fill('#parPin', '1234'); await pg.click('#parGo'); await pg.fill('#parPin', '1234'); await pg.click('#parGo'); await pg.wait_for_timeout(300)
        await pg.click('[data-ptab="settings"]'); await pg.wait_for_timeout(200)
        await pg.check('#parPiano'); await pg.wait_for_timeout(200)
        chips = await pg.locator('#parGoal [data-pgoal]').all_inner_texts(); print('goal options', chips)
        assert chips[0].startswith('45') and not any(c.startswith(('15', '30')) for c in chips)
        await pg.click('[data-pgoal="60"]'); await pg.wait_for_timeout(150)
        date = await pg.evaluate("()=>{const d=new Date();d.setDate(d.getDate()+20);return d.toISOString().slice(0,10)}")
        await pg.fill('#parExDate', date); await pg.dispatch_event('#parExDate', 'change'); await pg.wait_for_timeout(150)
        await pg.click('[data-pexr="7"]'); await pg.wait_for_timeout(150)
        await pg.click('#parClose'); await pg.wait_for_timeout(300)
        assert await pg.locator('#pracBox .prac').count() == 1, 'row shows once switched on'
        print('home row:', (await pg.inner_text('#pracBox')).replace('\n', ' | '))
        # check in 60 minutes: goal star, coins, streak
        coins0 = await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_inv'))[window.__bb.S.kid]?.coins||0")
        await pg.click('#prBtn'); await pg.wait_for_timeout(150)
        mins = await pg.locator('[data-prmin]').all_inner_texts(); print('minute options', mins)
        assert '⭐' in [m for m in mins if m.startswith('60')][0]
        await pg.click('[data-prmin="60"]'); await pg.wait_for_timeout(400)
        coins1 = await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_inv'))[window.__bb.S.kid].coins")
        assert coins1 - coins0 >= 20, (coins0, coins1)
        assert '🔥 1' in await pg.inner_text('#pracBox')
        # a training round at the exam level: answer everything right where possible
        await clear(pg)
        hp_before = await pg.evaluate("()=>document.querySelector('.php i').style.width")
        await pg.click('#exBtn'); await pg.wait_for_timeout(700)
        assert 'RCM 7' in await pg.inner_text('#whoTag')
        for _ in range(80):
            if await pg.is_visible('#reveal'): await clear(pg); continue
            if await pg.is_visible('#vDone'): break
            if await pg.is_visible('#fb.on'): await pg.evaluate("()=>document.getElementById('nextBtn').click()"); await pg.wait_for_timeout(150); continue
            q = await pg.evaluate("()=>{const q=window.__bb.S.qs[window.__bb.S.i];return q?{kind:q.kind,ans:q.ans}:null}")
            if not q: await pg.wait_for_timeout(150); continue
            if q['kind'] == 'tap':
                if not await pg.locator('#tapBtn').count(): await pg.wait_for_timeout(150); continue
                await pg.evaluate("""async()=>{const q=window.__bb.S.qs[window.__bb.S.i],ds=q.rh.durs,btn=document.getElementById('tapBtn');for(let i=0;i<ds.length;i++){btn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));if(i<ds.length-1)await new Promise(r=>setTimeout(r,ds[i]*450))}}""")
                await pg.wait_for_timeout(500); continue
            ok = await pg.evaluate("(i)=>{const b=document.querySelector('#choices [data-i=\"'+i+'\"]');if(!b||b.disabled)return false;b.click();return true}", q['ans'])
            await pg.wait_for_timeout(150 if ok else 250)
        await pg.wait_for_timeout(900); assert await pg.is_visible('#vDone')
        print('done:', await pg.inner_text('#doneMsg'))
        st = await pg.evaluate("()=>{const v=JSON.parse(localStorage.getItem('mq_inv'))[window.__bb.S.kid].pr;return v}")
        assert any(sc >= 6 for d in st['ex'].values() for sc in d.values()), st
        await clear(pg)
        await pg.goto(U + '?bbtest'); await pg.wait_for_timeout(700); await pg.click('.kid >> nth=0'); await pg.wait_for_timeout(300); await clear(pg)
        hp_after = await pg.evaluate("()=>document.querySelector('.php i').style.width")
        print('boss health', hp_before, '->', hp_after); assert float(hp_after[:-1]) < float(hp_before[:-1])
        # parent report
        await clear(pg)
        await pg.click('#navPar'); await pg.wait_for_timeout(200); await pg.fill('#parPin', '1234'); await pg.click('#parGo'); await pg.wait_for_timeout(300)
        await pg.click('[data-ptab="report"]'); await pg.wait_for_timeout(200)
        rep = await pg.inner_text('#parSheet'); assert 'Piano practice' in rep and 'RCM 7 exam' in rep
        print('report ok')
        print('errors', errs); assert not errs
        await b.close()

asyncio.run(main())
