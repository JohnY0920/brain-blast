"""Skill and item tips in battle: hovering a skill (even a greyed-out one) shows its name, cost and effect; leaving hides it;
a tap on a touch screen shows it for a few seconds. Run against BB_URL."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':820,'height':1000});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="2"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(300)
        await pg.evaluate("()=>{const a=JSON.parse(localStorage.getItem('mq_inv'));for(const k in a){a[k].items={candy:1,potion:2};a[k].tut=4}localStorage.setItem('mq_inv',JSON.stringify(a))}")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        await pg.click('[data-s=spell]');await pg.click('#battleBtn');await pg.wait_for_timeout(300);await pg.click('#bsGo');await pg.wait_for_timeout(900)
        assert await pg.is_visible('#skBar')
        dis=await pg.is_disabled('#ultBtn');print('ult disabled at start:',dis)
        await pg.hover('#ultBtn',force=True);await pg.wait_for_timeout(200)
        t=await pg.inner_text('#skTip');print('hover ult:',t.replace('\n',' | '));assert await pg.is_visible('#skTip') and '⚡' in t and 'energy' in t
        await pg.screenshot(path='/tmp/tip_ult.png')
        await pg.hover('[data-item="potion"]',force=True);await pg.wait_for_timeout(200)
        t=await pg.inner_text('#skTip');print('hover potion:',t.replace('\n',' | '));assert 'Potion' in t
        await pg.mouse.move(5,5);await pg.wait_for_timeout(200);assert await pg.is_hidden('#skTip')
        print('errors',errs);await b.close()
asyncio.run(main())
