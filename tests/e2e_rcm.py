"""RCM page for piano families (public/rcm, docs/landing.md "RCM page"): English first with a 中文 switch, the sample
card with real piano sound (sampled notes and a piano masters clip), the screenshots, the source tag for stats, and
Start free going into the app."""
import asyncio, os
from playwright.async_api import async_playwright
U = os.environ.get('BB_URL', 'http://localhost:5173/')

async def main():
    async with async_playwright() as p:
        exe = os.environ.get('CHROME_PATH')
        b = await p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, locale='zh-CN'); pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        got = []; pg.on('response', lambda r: got.append((r.url, r.status)) if '/piano/' in r.url else None)
        await pg.goto(U + 'rcm/?src=XHS'); await pg.wait_for_timeout(600)
        h = await pg.inner_text('h1'); print('hero:', h); assert 'Piano theory' in h
        assert await pg.evaluate("localStorage.getItem('bb_src')") == 'xhs', 'the ?src tag is kept for stats'
        for img in ['r_ear', 'r_sight', 'r_piano', 'r_prac', 'q_theory']:
            assert await pg.evaluate(f"fetch('/landing/{img}.webp').then(r=>r.ok)"), img
        # sample card: ear question with sound
        assert 'interval' in await pg.inner_text('#dQ') and await pg.is_visible('#dPlay')
        await pg.click('#dPlay'); await pg.wait_for_timeout(1500)
        assert any(u.endswith('/piano/notes/n60.mp3') and s == 200 for u, s in got) and any(u.endswith('/piano/notes/n66.mp3') for u, s in got), got
        await pg.click('#dOpts [data-o="2"]'); fb = await pg.inner_text('#dFb'); print('ear:', fb); assert fb.startswith('Right')
        await pg.click('#dNext'); assert 'Which piece' in await pg.inner_text('#dQ')
        await pg.click('#dPlay'); await pg.wait_for_timeout(1200)
        assert any(u.endswith('/piano/elise.mp3') for u, s in got), got
        await pg.click('#dOpts [data-o="0"]'); fb = await pg.inner_text('#dFb'); print('piece:', fb); assert fb.startswith('Not quite') and 'Für Elise' in fb
        await pg.click('#dNext'); assert not await pg.is_visible('#dPlay'), 'theory has no sound button'
        await pg.click('#dOpts [data-o="1"]'); assert (await pg.inner_text('#dFb')).startswith('Right')
        await pg.click('#dNext'); await pg.click('#dPlay'); await pg.wait_for_timeout(800)
        assert await pg.locator('#dOpts button').count() == 2
        # language
        await pg.click('[data-lang="zh"]'); hz = await pg.inner_text('h1'); print('zh:', hz); assert '乐理' in hz
        assert '耳' in await pg.inner_text('#dSubj') and await pg.get_attribute('img[src="/landing/r_ear.webp"]', 'alt') == '练耳题：听一听，这是什么音程？'
        await pg.click('[data-lang="en"]')
        await pg.screenshot(path='/tmp/rcm_mobile.png', full_page=True)
        # without a tag the source is 'rcm'; a first tag is never overwritten
        await pg.evaluate("localStorage.removeItem('bb_src')"); await pg.goto(U + 'rcm/'); await pg.wait_for_timeout(300)
        assert await pg.evaluate("localStorage.getItem('bb_src')") == 'rcm'
        await pg.goto(U + 'rcm/?src=wechat'); await pg.wait_for_timeout(300)
        assert await pg.evaluate("localStorage.getItem('bb_src')") == 'rcm'
        # Start free opens Add a player in the app
        await pg.click('.hero a[href="/?start=1"]'); await pg.wait_for_timeout(1200)
        assert await pg.is_visible('#guestSheet'); print('start free opens Add a player')
        # the home page links here
        await pg.goto(U + 'home/'); await pg.wait_for_timeout(300); assert await pg.locator('a[href="/rcm/"]').count() == 1
        print('errors', errs); assert not errs
        await b.close()

asyncio.run(main())
