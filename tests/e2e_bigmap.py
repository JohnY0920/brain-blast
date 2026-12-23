"""Adventure big world map: one row of islands per land, joined by small rainbow bridges; a new player starts at the
entrance of the land in focus; the buddy walks between lands (math -> ... -> spelling) along open roads and bridges; the bridge to World 2 opens only after the World 1 castle has a star;
dragging moves the camera and never counts as a tap; zoom buttons; the position is kept after a reload; land tabs move the
camera without moving the buddy."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
KID="JSON.parse(localStorage.mq_settings).guests[0].id"
async def setstars(pg,r):
    await pg.evaluate(f"r=>{{const a={{}};a[{KID}]={{r,ts:Date.now()}};localStorage.mq_adv=JSON.stringify(a)}}",r)
async def openadv(pg):
    await pg.goto(U+'?bbtest');await pg.wait_for_timeout(700);await pg.click('#advBtn');await pg.wait_for_timeout(800)
async def pos(pg):return await pg.evaluate("()=>window.__bb.adv.pos")
async def cam(pg):return await pg.evaluate("()=>{const c=window.__bb.adv.cam;return [Math.round(c.x),Math.round(c.y),+c.z.toFixed(2)]}")
async def go(pg,node,sheet=True):
    await pg.eval_on_selector(f'[data-node="{node}"]','e=>e.click()')
    if sheet:await pg.wait_for_selector('#advSheet:not([hidden])',timeout=8000);await pg.click('#advNo')
    else:await pg.wait_for_timeout(3000)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':400,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(800)
        await pg.fill('#gName','Ava');await pg.click('[data-gg="4"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
        await pg.evaluate(f"()=>{{const v=JSON.parse(localStorage.mq_inv||'{{}}');v[{KID}]=Object.assign(v[{KID}]||{{}},{{tut:3}});localStorage.mq_inv=JSON.stringify(v)}}")
        await setstars(pg,{'math':{'stars':[3,3,3,3,3,3,3,3,3,3,3,0]},'spell':{'stars':[2]+[0]*11}})
        await openadv(pg);print('new player starts at',await pos(pg));assert (await pos(pg)).endswith('|1|0')
        lands=await pg.eval_on_selector_all('.aland:not(.w)','e=>e.length');print('lands',lands);assert lands==11 and await pg.locator('.advtitle').count()==0
        await pg.locator('#advVp').screenshot(path='/tmp/bigmap_hub.png')
        # walk: hub -> math stop 3, then across to spelling stop 2 (through Hoot's Island)
        await go(pg,'math|1|2');print('at',await pos(pg));assert await pos(pg)=='math|1|2'
        t=await pg.inner_text('#advWorlds .awn.on');assert 'World 1' in t
        await go(pg,'spell|1|1');print('walked across lands to',await pos(pg),'| land tab on',(await pg.inner_text('#advRegs [aria-pressed="true"] b')));assert await pos(pg)=='spell|1|1'
        # locked: spelling stop 3 (needs stop 2), world 2 of math (castle not beaten)
        assert await pg.eval_on_selector('[data-node="spell|1|1"]','e=>e.disabled')==False and await pg.eval_on_selector('[data-node="spell|1|2"]','e=>e.disabled')
        assert await pg.locator('[data-node="math|2|0"]').count()==0;print('world 2 bridge drawn locked')
        # beat the castle: the bridge opens and world 2 is reachable on foot
        await setstars(pg,{'math':{'stars':[3]*12},'spell':{'stars':[2]+[0]*11}});await openadv(pg)
        print('position kept after reload:',await pos(pg));assert await pos(pg)=='spell|1|1'
        await go(pg,'math|2|0');print('walked over the bridge to',await pos(pg),'| world strip on',await pg.inner_text('#advWorlds .awn.on b'));assert await pos(pg)=='math|2|0'
        await pg.locator('#advVp').screenshot(path='/tmp/bigmap_w2.png')
        # drag moves the camera, not the buddy, and is not a tap
        c0=await cam(pg);box=await pg.locator('#advVp').bounding_box();x,y=box['x']+box['width']/2,box['y']+box['height']/2
        await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x-120,y-80,steps=6);await pg.mouse.up();await pg.wait_for_timeout(300)
        c1=await cam(pg);print('drag camera',c0,'->',c1);assert c1[:2]!=c0[:2] and await pos(pg)=='math|2|0' and not await pg.is_visible('#advSheet')
        # zoom
        await pg.click('[data-azoom="-1"]');await pg.wait_for_timeout(300);z=(await cam(pg))[2];print('zoom out ->',z);assert z<c1[2]
        await pg.click('[data-ame]');await pg.wait_for_timeout(400)
        # land tab moves the camera only
        c2=await cam(pg);await pg.click('[data-areg="geo"]');await pg.wait_for_timeout(500);c3=await cam(pg);want=await pg.evaluate("()=>{const n=document.querySelector('[data-node=\"geo|1|0\"]');return n&&n.closest('.apadw').style.left}");print('geo tab: camera',c2,'->',c3,'buddy still',await pos(pg),'| geo stop 1 at',want);assert await pos(pg)=='math|2|0' and c3[:2]!=c2[:2]
        # Chinese labels
        await pg.evaluate("()=>{localStorage.mq_lang=JSON.stringify('zh')}");await openadv(pg)
        t=await pg.inner_text('.aland');print('zh land:',t);assert '数字山脉' in t
        print('errors',errs);await b.close()
asyncio.run(main())
