"""Daily quests from Professor Hoot (the owl): the slim bar and its line show on home, Go opens the right mode,
a finished quest makes Pip ask you to claim, claiming gives coins and Pip's thank-you line, and Chinese works. Run against BB_URL."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':400,'height':860});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and errs.append('console:'+m.text))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="3"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
        bar=await pg.inner_text('#qToggle');print('bar:',bar.replace('\n',' | '))
        h=await pg.evaluate("()=>document.querySelector('#qToggle').getBoundingClientRect().height");print('bar height',h);assert h<=48
        assert await pg.locator('.qbar .qav svg').count()==1 and await pg.locator('.qbody[hidden]').count()==1
        await pg.click('#qToggle');await pg.wait_for_timeout(200)
        say=await pg.inner_text('.qsay');print('owl says:',say);assert 'Ava' in say
        gos=await pg.locator('[data-go]').count();print('go buttons',gos);assert gos==3
        first=await pg.get_attribute('[data-go]','data-go');print('first quest',first)
        await pg.screenshot(path='/tmp/quests_home.png')
        await pg.click('[data-go]');await pg.wait_for_timeout(700)
        on=await pg.evaluate("()=>[...document.querySelectorAll('.view.on')].map(v=>v.id).join(',')+'|'+[...document.querySelectorAll('.sheet:not([hidden]),[id$=Sheet]:not([hidden])')].map(s=>s.id).join(',')")
        print('after go:',on);assert on!='vHome|',on
        # mark the first quest done and reload: Pip asks to claim
        kid=await pg.evaluate("()=>JSON.parse(localStorage.getItem('mq_settings')).guests[0].id")
        await pg.evaluate("""kid=>{const a=JSON.parse(localStorage.getItem('mq_inv'));const q=a[kid].q;q.list[0].n=99;q.list[0].done=true;localStorage.setItem('mq_inv',JSON.stringify(a))}""",kid)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        bar=await pg.inner_text('#qToggle');say=await pg.inner_text('.qsay');print('bar:',bar.replace('\n',' | '),'| owl says:',say)
        assert 'Reward ready' in bar and 'Claim' in say
        assert await pg.locator('.qbar.ready').count()==1
        coins0=await pg.evaluate("kid=>JSON.parse(localStorage.getItem('mq_inv'))[kid].coins||0",kid)
        await pg.click('[data-claim]');await pg.wait_for_timeout(400)
        coins1=await pg.evaluate("kid=>JSON.parse(localStorage.getItem('mq_inv'))[kid].coins||0",kid)
        say=await pg.inner_text('.qsay');print('owl says:',say,'coins',coins0,'->',coins1)
        assert coins1==coins0+25 and 'Here you go' in say
        await pg.screenshot(path='/tmp/quests_claim.png')
        # Chinese
        await pg.evaluate("()=>localStorage.setItem('mq_lang',JSON.stringify('zh'))")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        bar=await pg.inner_text('#qToggle');print('bar (zh):',bar.replace('\n',' | '))
        assert '任务' in bar
        await pg.screenshot(path='/tmp/quests_zh.png')
        print('errors',errs);await b.close()
asyncio.run(main())
