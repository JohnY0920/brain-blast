"""Member progress report in the parent area (docs/parent.md): a non-member sees a locked preview that links to the
Membership tab; a member sees totals, per-subject accuracy with trend lines, strengths / needs practice, math by
question type, the 30/90-day switch and the full mistakes list. Supabase and /api are faked."""
import asyncio,os,json,time
from playwright.async_api import async_playwright
from e2e_account import FAKE,add_player
U=os.environ.get('BB_URL','http://localhost:5173/')
FAKE3=FAKE.replace("async signOut(){","async getSession(){return{data:{session:user?{user,access_token:'tok_'+user.id}:null}}},\n  async signOut(){").replace(
 " channel(){"," async rpc(n){if(n==='bb_my_membership'){const m=JSON.parse(localStorage.getItem('__mem')||'null');return{data:m?[m]:[],error:null}}if(n==='bb_set_weekly'){const m=JSON.parse(localStorage.getItem('__mem')||'{}');m.weekly=!!arguments[1].p_on;m.weekly_lang=arguments[1].p_lang;localStorage.setItem('__mem',JSON.stringify(m));return{data:m.weekly,error:null}}return{data:null,error:{message:'no'}}},\n channel(){")
assert 'getSession' in FAKE3 and 'bb_my_membership' in FAKE3
KID="JSON.parse(localStorage.mq_settings).guests[0].id"
async def parent(pg,first=False):
    await pg.click('#setBtn');await pg.wait_for_timeout(200);await pg.click('#parentBtn');await pg.wait_for_timeout(200)
    await pg.fill('#parPin','1234');await pg.click('#parGo')
    if first:await pg.fill('#parPin','1234');await pg.click('#parGo')
    await pg.wait_for_timeout(300)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844});await ctx.add_init_script(FAKE3);pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:'is sandboxed' in str(e) or errs.append(str(e)))  # the test's fake sign-in script also runs in the sandboxed preview frame
        await ctx.route('**/api/portal',lambda r:r.fulfill(status=200,content_type='application/json',body='{"status":"none"}'))
        prev=[]
        async def weekly(route):
            prev.append({'auth':route.request.headers.get('authorization'),'body':json.loads(route.request.post_data or '{}')})
            await route.fulfill(status=200,content_type='application/json',body=json.dumps({'subject':'s','html':'<h1>Weekly report</h1><p>Ava</p>','text':''}))
        await ctx.route('**/api/weekly',weekly)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await add_player(pg,'Ava')
        # 40 rounds over 60 days: math (getting better), Chinese (weaker), science (strong)
        now=int(time.time()*1000)
        await pg.evaluate(f"""()=>{{const k={KID},now={now},rows=[];const sc={{math:i=>5+Math.floor(i/4),zh:i=>5,sci:i=>9}};
          for(let i=0;i<40;i++){{const sid=['math','zh','sci'][i%3],ts=now-(60-i*1.5)*864e5;rows.push({{id:'r'+i,kid:k,date:new Date(ts).toISOString().slice(0,10),ts,subject:sid,type:sid==='math'?(i%2?'mul':'add'):'mix',level:3+(i>30?1:0),score:Math.min(10,sc[sid](i)),total:10}})}}
          localStorage.mq_rounds=JSON.stringify(rows);
          const w={{}};w[k]={{list:[{{sid:'zh',lv:2,ts:now,x:3,n:0,q:{{kind:'choice',q:'How is this character read?',big:'森',choices:[{{t:'sēn'}},{{t:'mù'}}],ans:0}}}}],m:{{}}}};localStorage.mq_wrong=JSON.stringify(w)}}""")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        await parent(pg,first=True)
        t=await pg.inner_text('#parProg');print('signed out:',t.replace('\n',' ')[:120]);assert 'Members see accuracy trends' in t and await pg.locator('#progJoin').count()==1
        await pg.click('#progJoin');await pg.wait_for_selector('#parMemBox');print('locked preview links to the Membership tab')
        # member
        await pg.evaluate("async()=>{await syncVerify('mom@x.com','1')}");await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.setItem('__mem',JSON.stringify({status:'active',interval:'month',current_period_end:'2027-02-01T00:00:00Z',customer:'cus_1',subscription:'sub_1'}))")
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await parent(pg)
        await pg.wait_for_selector('#progWin',timeout=15000)
        t=await pg.inner_text('#parProg');print('member 30d:',t.replace('\n',' | ')[:300])
        assert 'Learning progress' in t and 'right answers' in t and 'Math' in t and await pg.locator('.pspark').count()>=1
        assert 'Strongest' in t and 'Science' in t.split('Needs practice')[0].split('Strongest')[1]
        assert 'Chinese' in t.split('Needs practice')[1].split('\n')[1]
        n30=int(t.split('\n')[t.split('\n').index('rounds')-1]) if 'rounds' in t.split('\n') else None
        await pg.click('[data-pwin="90"]');await pg.wait_for_timeout(200)
        t90=await pg.inner_text('#parProg');n90=int(t90.split('\n')[t90.split('\n').index('rounds')-1])
        print('rounds 30d/90d:',n30,n90);assert n90==40 and n30 is not None and n30<n90
        assert 'Math by question type' in t90
        tp=await pg.inner_text('.ptips');print('tips:',tp.replace('\n',' | ')[:300])
        assert 'Chinese characters is the hardest' in tp and 'due for review' in tp and 'Science looks easy' in tp
        assert await pg.locator('.ptips a[href="https://www.khanacademy.org/science"]').count()==1
        t=await pg.inner_text('.pall');print('mistakes:',t.replace('\n',' ')[:120]);assert 'Answer: sēn' in t and '3× wrong' in t
        # weekly email: switch on, preview
        assert await pg.locator('#wkOn').count()==1 and not await pg.is_checked('#wkOn')
        await pg.click('#wkOn');await pg.wait_for_timeout(500)
        m=await pg.evaluate("JSON.parse(localStorage.__mem)");print('weekly on:',m.get('weekly'),m.get('weekly_lang'));assert m['weekly'] is True and m['weekly_lang']=='en'
        assert await pg.is_checked('#wkOn') and 'Sunday' in await pg.inner_text('#wkMsg')
        await pg.click('#wkPrev');await pg.wait_for_selector('#wkView iframe',timeout=5000)
        assert prev[-1]['body']=={'action':'preview','lang':'en'} and prev[-1]['auth'].startswith('Bearer ')
        fr=pg.frame_locator('#wkView iframe');assert 'Weekly report' in await fr.locator('h1').inner_text();print('preview shown')
        await pg.click('#wkClose');assert await pg.locator('#wkView').count()==0
        await pg.click('#wkOn');await pg.wait_for_timeout(500);assert await pg.evaluate("JSON.parse(localStorage.__mem).weekly") is False;print('weekly off')
        await pg.evaluate("document.getElementById('parProg').scrollIntoView()");await pg.screenshot(path='/tmp/progress.png')
        # Chinese UI
        await pg.evaluate("localStorage.setItem('mq_lang',JSON.stringify('zh'))");await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await parent(pg)
        await pg.wait_for_selector('#progWin',timeout=15000);t=await pg.inner_text('#parProg');assert '学习进度' in t and '正确率' in t;print('zh ok')
        print('errors',errs);assert not errs
        await b.close()
asyncio.run(main())
