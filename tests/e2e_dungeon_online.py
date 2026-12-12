"""Online team raids over the local test transport (?bbnet=local: tabs talk over BroadcastChannel).
1) host + 2 friends clear a raid together; 2) a friend leaves mid-raid and the computer takes over. Run against BB_URL."""
import asyncio,os,random
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')+'?bbtest&bbnet=local'+os.environ.get('BB_EXTRA','')
async def answer_loop(pg,tag,right=True,stop_after=None):
    rounds=0;arms=[0,0]
    while rounds<60:
        if await pg.is_visible('#vBattle'):break
        if stop_after is not None and rounds>=stop_after:return rounds
        if await pg.is_visible('#dgPick'):
            await pg.click('#dgPick [data-pick]');await pg.wait_for_timeout(200);continue
        if await pg.is_visible('#fb.on'):
            if not await pg.is_disabled('#nextBtn'):
                await pg.wait_for_timeout(150)
                try: await pg.click('#nextBtn',timeout=3000)
                except Exception: print(tag,'next not clickable; view:',await pg.evaluate("()=>[document.querySelector('.view.on')?.id,window.__bb.S.phase,getComputedStyle(document.querySelector('#nextBtn')).display,document.querySelector('#fb').className]"))
            await pg.wait_for_timeout(200);continue
        q=await pg.evaluate('()=>{const S=window.__bb.S,q=S.qs[S.i];return q&&S.phase==="ask"?{kind:q.kind,ans:q.ans}:null}')
        if q:
            # arm the ultimate when it is ready, otherwise the skill now and then
            if await pg.is_enabled('#ultBtn') and await pg.is_visible('#ultBtn'): await pg.click('#ultBtn');arms[0]+=1
            elif await pg.is_visible('#skBtn') and await pg.is_enabled('#skBtn') and random.random()<.6: await pg.click('#skBtn');arms[1]+=1
        if not q: await pg.wait_for_timeout(150);continue
        if q['kind']=='pad':
            v=str(q['ans']) if right else '99999'
            for ch in v.replace('-','−'): await pg.click(f'#pad [data-k="{ch}"]')
            await pg.click('#pad [data-k="ok"]')
        else: await pg.click(f'#choices [data-i="{q["ans"] if right else (q["ans"]+1)%2}"]')
        rounds+=1;await pg.wait_for_timeout(150)
    await pg.wait_for_timeout(1200)
    print('  ',tag,'armed ult/skill',arms)
    return rounds
async def join(pg,code):
    await pg.goto(U);await pg.wait_for_timeout(800);await pg.click('#dungeonBtn');await pg.wait_for_timeout(300)
    await pg.fill('#dgCodeIn',code);await pg.click('#dgJoin');await pg.wait_for_timeout(1500)
async def shut(pg):
    # close every queued card (buddy unlocks, level-ups); they can arrive a moment after the result
    for _ in range(5):
        await pg.wait_for_timeout(1800)
        if await pg.is_visible('#reveal'): await pg.click('#rvOk')
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':820,'height':1100});errs=[]
        A=await ctx.new_page();A.on('pageerror',lambda e:errs.append('A '+str(e)))
        await A.goto(U);await A.wait_for_timeout(800)
        await A.fill('#gName','Ava');await A.click('[data-gg="3"]');await A.click('[data-sx="girl"]');await A.click('#gOk');await A.wait_for_timeout(300)
        await A.click('[data-s=math]');await A.click('#dungeonBtn');await A.wait_for_timeout(300);await A.screenshot(path='tests/out_dgo_sheet.png')
        await A.click('#dgHost');await A.wait_for_timeout(800);code=(await A.text_content('#dglBody .netcode')).strip();print('code',code)
        B=await ctx.new_page();B.on('pageerror',lambda e:errs.append('B '+str(e)));C=await ctx.new_page();C.on('pageerror',lambda e:errs.append('C '+str(e)))
        await join(B,code);await join(C,code);await A.wait_for_timeout(1500)
        print('lobby A',(await A.inner_text('#dglBody')).replace('\n',' | '))
        print('lobby B',(await B.inner_text('#dglBody')).replace('\n',' | '))
        await A.screenshot(path='tests/out_dgo_lobby.png')
        await A.click('#dglGo');await A.wait_for_timeout(1500)
        print('team on B',await B.locator('#dTeam .dmem').count(),'me B',await B.evaluate('()=>window.__bb.S.dg.me!=="me"'))
        r=await asyncio.gather(answer_loop(A,'A'),answer_loop(B,'B'),answer_loop(C,'C',right=False))
        print('rounds',r)
        for n,pg in (('A',A),('B',B),('C',C)):print(n,await pg.text_content('#bRes h2'),'|',(await pg.inner_text('#bRes ul')).replace('\n',' '))
        bossA=await A.evaluate('()=>window.__bb.S.dg.st.boss.hp');bossB=await B.evaluate('()=>window.__bb.S.dg.st.boss.hp');print('boss hp A/B',bossA,bossB)
        await A.screenshot(path='tests/out_dgo_result.png')
        print('team captain unlocked (A):',await A.evaluate("()=>Object.values(JSON.parse(localStorage.getItem('mq_settings')).avatars||{}).some(v=>v.includes('captain'))"))
        # 2) a friend leaves mid-raid
        for pg in (A,B,C):
            await shut(pg)
        await A.click('#bHome');await A.wait_for_timeout(300);await A.click('#dungeonBtn');await A.wait_for_timeout(300);await A.click('#dgHost');await A.wait_for_timeout(800)
        code=(await A.text_content('#dglBody .netcode')).strip();await join(B,code);await A.wait_for_timeout(1500);await A.click('#dglGo');await A.wait_for_timeout(1500)
        await asyncio.gather(answer_loop(A,'A',stop_after=2),answer_loop(B,'B',stop_after=2))
        await B.close();print('B closed; waiting for the computer to take over')
        r=await answer_loop(A,'A');print('A finished after',r,'more rounds:',await A.text_content('#bRes h2'))
        print('left label',await A.evaluate("()=>[...document.querySelectorAll('#dTeam .dmem b')].map(e=>e.textContent)"))
        # 3) the host leaves mid-raid: the next player takes over and the raid goes on
        await shut(A)
        await A.click('#bHome');await A.wait_for_timeout(300);await A.click('#dungeonBtn');await A.wait_for_timeout(300);await A.click('#dgHost');await A.wait_for_timeout(800)
        code=(await A.text_content('#dglBody .netcode')).strip()
        B2=await ctx.new_page();B2.on('pageerror',lambda e:errs.append('B2 '+str(e)))
        for pg in (B2,C):
            if pg is C:
                await shut(C)
            await join(pg,code)
        await A.wait_for_timeout(1500);await A.click('#dglGo');await A.wait_for_timeout(1500)
        await asyncio.gather(answer_loop(A,'A',stop_after=2),answer_loop(B2,'B2',stop_after=2),answer_loop(C,'C',stop_after=2))
        await A.close();print('host closed; the others carry on')
        r=await asyncio.gather(answer_loop(B2,'B2'),answer_loop(C,'C'))
        print('after host left: rounds',r,'|',await B2.text_content('#bRes h2'),'|',await C.text_content('#bRes h2'),'| boss hp',await B2.evaluate('()=>window.__bb.S.dg.st.boss.hp'),await C.evaluate('()=>window.__bb.S.dg.st.boss.hp'))
        print('errors',errs);await b.close()
asyncio.run(main())
