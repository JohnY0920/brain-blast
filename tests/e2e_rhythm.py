"""Rhythm tapping: sight-reading and ear-training rounds include tap questions; tapping the right rhythm (at any steady
tempo) is graded right, a wrong rhythm is graded wrong, the notation shows, and the round still finishes."""
import asyncio, os
from playwright.async_api import async_playwright
U = os.environ.get('BB_URL', 'http://localhost:5173/')

TAP_JS = """async(spb)=>{const q=window.__bb.S.qs[window.__bb.S.i];const ds=q.rh.durs;const btn=document.getElementById('tapBtn');
  for(let i=0;i<ds.length;i++){btn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));if(i<ds.length-1)await new Promise(r=>setTimeout(r,ds[i]*spb*1000))}
  return ds.length}"""
BAD_JS = """async()=>{const q=window.__bb.S.qs[window.__bb.S.i];const ds=q.rh.durs;const btn=document.getElementById('tapBtn');
  for(let i=0;i<ds.length;i++){btn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await new Promise(r=>setTimeout(r,(i%2?120:900)))}}"""

async def play_round(pg, sid, want_good, want_bad):
    await pg.click(f'[data-s="{sid}"]'); await pg.wait_for_timeout(200)
    await pg.click('#startBtn'); await pg.wait_for_timeout(700)
    good = bad = 0; seen_vis = False
    for _ in range(60):
        if await pg.is_visible('#vDone'): break
        if await pg.is_visible('#fb.on'):
            await pg.click('#nextBtn'); await pg.wait_for_timeout(200); continue
        kind = await pg.evaluate("()=>{const q=window.__bb.S.qs[window.__bb.S.i];return q&&q.kind}")
        if kind == 'tap':
            if not await pg.locator('#tapPad.on #tapBtn').count(): await pg.wait_for_timeout(200); continue
            ear = await pg.evaluate("()=>window.__bb.S.qs[window.__bb.S.i].ear")
            if not ear: seen_vis = seen_vis or await pg.locator('#qVis svg.rhythm').count() > 0
            if good < want_good:
                await pg.evaluate(TAP_JS, 0.45); await pg.wait_for_selector('#fb.on', timeout=4000)
                ok = await pg.evaluate("()=>window.__bb.S.qs[window.__bb.S.i].tapRes.ok"); assert ok, 'steady correct taps should pass'
                good += 1
            elif bad < want_bad:
                await pg.evaluate(BAD_JS); await pg.wait_for_selector('#fb.on', timeout=4000)
                ok = await pg.evaluate("()=>window.__bb.S.qs[window.__bb.S.i].tapRes.ok"); assert not ok, 'uneven taps should fail'
                bad += 1
            else:
                await pg.evaluate(TAP_JS, 0.6); await pg.wait_for_selector('#fb.on', timeout=4000)
            continue
        await pg.click('#choices [data-i="0"]'); await pg.wait_for_timeout(150)
    await pg.wait_for_timeout(900)
    assert await pg.is_visible('#vDone'), 'round should finish'
    return good, bad, seen_vis

async def main():
    async with async_playwright() as p:
        exe = os.environ.get('CHROME_PATH')
        b = await p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 820, 'height': 1000})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + '?bbtest'); await pg.wait_for_timeout(900)
        await pg.fill('#gName', 'Rio'); await pg.click('[data-gg="4"]'); await pg.click('#gOk'); await pg.wait_for_timeout(300)
        await pg.click('.kid >> nth=0'); await pg.wait_for_timeout(200)
        tg = tb = 0; vis = False
        for sid in ['sight', 'sight', 'ear', 'sight']:
            g, bd, v = await play_round(pg, sid, 1, 1); tg += g; tb += bd; vis = vis or v
            await pg.goto(U + '?bbtest'); await pg.wait_for_timeout(700)
            if await pg.locator('.kid').count(): await pg.click('.kid >> nth=0')
            if tg >= 2 and tb >= 1 and vis: break
        print('tap questions graded right', tg, 'wrong', tb, 'notation shown', vis)
        assert tg >= 1 and tb >= 1 and vis
        print('errors', errs); assert not errs
        await b.close()

asyncio.run(main())
