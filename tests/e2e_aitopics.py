"""AI practice topics (docs/ai-topics.md): parent area form → /api/gen (faked here) → preview → save → "My topics" on
the home screen → a 10-question round from the set → best score shown → synced in mq_custom → delete. Also checks the
signed-out and not-a-member messages and that the request carries the parent's session token."""
import asyncio,os,json
from playwright.async_api import async_playwright
from e2e_account import FAKE,add_player
U=os.environ.get('BB_URL','http://localhost:5173/')
FAKE2=FAKE.replace("async signOut(){","async getSession(){return{data:{session:user?{user,access_token:'tok_'+user.id}:null}}},\n  async signOut(){")
assert FAKE2!=FAKE
def qset(n=10):
    return {'title':{'en':'Habitats','zh':'栖息地'},'grade':'grade 4','lang':'both','cost':0.05,'questions':[
        {'q':{'en':f'Where does animal {i} live?','zh':f'动物{i}住在哪里？'},'a':{'en':f'forest {i}','zh':f'森林{i}'},
         'w':[{'en':f'sea {i}','zh':f'海{i}'},{'en':f'desert {i}','zh':f'沙漠{i}'},{'en':f'city {i}','zh':f'城市{i}'}],'why':{'en':'It needs trees.','zh':'它需要树。'}} for i in range(n)]}
async def parent(pg,first=False):
    await pg.click('#setBtn');await pg.wait_for_timeout(200);await pg.click('#parentBtn');await pg.wait_for_timeout(200)
    await pg.fill('#parPin','1234');await pg.click('#parGo')
    if first:await pg.fill('#parPin','1234');await pg.click('#parGo')
    await pg.wait_for_timeout(300)
    await pg.click('[data-ptab="ai"]');await pg.wait_for_timeout(150)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844});await ctx.add_init_script(FAKE2);pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        mode={'r':'ok'};seen=[]
        async def gen(route):
            seen.append({'auth':route.request.headers.get('authorization'),'body':json.loads(route.request.post_data or '{}')})
            if mode['r']=='member':await route.fulfill(status=403,content_type='application/json',body='{"error":"not_member"}')
            else:await route.fulfill(status=200,content_type='application/json',body=json.dumps(qset()))
        await ctx.route('**/api/gen',gen)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await add_player(pg,'Ava')
        assert not await pg.is_visible('#myTopics');print('no topics yet: row hidden')
        # signed out
        await parent(pg,first=True)
        assert await pg.locator('#parAIBox').count()==1
        await pg.fill('#aiTopic','Grade 4 habitats');await pg.click('#aiGo');await pg.wait_for_timeout(300)
        m=await pg.inner_text('#aiMsg');print('signed out:',m);assert 'Sign in' in m and not seen
        await pg.click('#parX') if await pg.locator('#parX').count() else await pg.keyboard.press('Escape')
        # sign in, not a member
        await pg.evaluate("async()=>{await syncVerify('mom@x.com','1')}");await pg.wait_for_timeout(800)
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await parent(pg)
        mode['r']='member';await pg.fill('#aiTopic','Grade 4 habitats');await pg.click('#aiGo');await pg.wait_for_timeout(500)
        m=await pg.inner_text('#aiMsg');print('not a member:',m);assert 'membership' in m and seen[-1]['auth']=='Bearer tok_u_mom@x.com'
        # member: generate, preview, remove one, save
        mode['r']='ok';await pg.select_option('#aiGrade','grade 4');await pg.select_option('#aiCount','15');await pg.click('#aiGo');await pg.wait_for_timeout(600)
        print('sent:',seen[-1]['body']);assert seen[-1]['body']['topic']=='Grade 4 habitats' and seen[-1]['body']['grade']=='grade 4' and seen[-1]['body']['count']==15
        n=await pg.locator('.aidraft li').count();print('preview questions:',n);assert n==10
        await pg.click('[data-aidrop="0"]');assert await pg.locator('.aidraft li').count()==9
        await pg.screenshot(path='/tmp/ai_preview.png')
        await pg.click('#aiSave');await pg.wait_for_timeout(300);print('saved:',await pg.inner_text('#aiMsg'))
        assert await pg.locator('.ailist li').count()==1
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        assert await pg.is_visible('#myTopics');t=await pg.inner_text('#myTopics');print('home:',t.replace('\n',' '));assert 'Habitats' in t
        # play a round from the set
        await pg.click('[data-topic]');await pg.wait_for_timeout(800)
        tag=await pg.inner_text('#whoTag');print('round:',tag.replace('\n',' '));assert 'Habitats' in tag
        for i in range(80):
            if await pg.is_visible('#vDone'):break
            if await pg.is_visible('#reveal'):await pg.click('#rvOk');continue
            if await pg.is_visible('#fb.on'):
                await pg.wait_for_timeout(150)
                try:await pg.click('#nextBtn',timeout=2000)
                except Exception:pass
                continue
            if await pg.is_visible('#choices.on'):
                q=await pg.evaluate("()=>{const S=window.__bb.S;return S.qs[S.i]}")
                assert 'Where does animal' in q['q'] or '住在哪里' in q['q'],q['q']
                await pg.click(f'#choices [data-i="{q["ans"]}"]')
            await pg.wait_for_timeout(200)
        assert await pg.is_visible('#vDone');print('done:',await pg.inner_text('#doneMsg'))
        await pg.click('#homeBtn') if await pg.locator('#homeBtn').count() else await pg.goto(U+'?bbtest')
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);t=await pg.inner_text('#myTopics');print('best:',t.replace('\n',' '));assert '10/10' in t
        # synced
        await pg.wait_for_timeout(4500);cloud=await pg.evaluate("()=>JSON.parse(localStorage.__fakecloud)['u_mom@x.com'].keys.mq_custom")
        assert cloud and any(v.get('title',{}).get('en')=='Habitats' for v in cloud.values());print('mq_custom synced to the cloud')
        # Chinese UI shows the Chinese text
        await pg.evaluate("localStorage.setItem('mq_lang',JSON.stringify('zh'))");await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900)
        assert '栖息地' in await pg.inner_text('#myTopics')
        # delete
        await pg.evaluate("localStorage.setItem('mq_lang',JSON.stringify('en'))");await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);await parent(pg)
        await pg.click('[data-aidel]');await pg.wait_for_timeout(200);assert await pg.locator('.ailist li').count()==0
        await pg.goto(U+'?bbtest');await pg.wait_for_timeout(900);assert not await pg.is_visible('#myTopics');print('deleted')
        print('errors',errs);assert not errs
        await b.close()
asyncio.run(main())
