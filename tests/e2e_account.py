"""Account switching on one device, against a fake Supabase client kept in localStorage ('__fakecloud').
Checks that signing out clears the family's players from the device and that another account never sees them."""
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('BB_URL','http://localhost:5173/')
FAKE=r"""(()=>{const db=()=>JSON.parse(localStorage.getItem('__fakecloud')||'{}'),save=d=>localStorage.setItem('__fakecloud',JSON.stringify(d));
let user=JSON.parse(localStorage.getItem('__fakeuser')||'null');const subs=[];
const client={auth:{onAuthStateChange(cb){subs.push(cb);setTimeout(()=>cb('INIT',user?{user}:null),0);return{data:{subscription:{unsubscribe(){}}}}},
  async signInWithOtp(){return{error:null}},
  async verifyOtp({email}){user={id:'u_'+email,email};localStorage.setItem('__fakeuser',JSON.stringify(user));localStorage.setItem('bb-auth','x');return{data:{user},error:null}},
  async signOut(){user=null;localStorage.removeItem('__fakeuser');localStorage.removeItem('bb-auth');return{error:null}}},
 from(){let uid=null;const q={select(){return q},eq(k,v){uid=v;return q},async maybeSingle(){const r=db()[uid];return{data:r?{data:r}:null,error:null}},
   async upsert(row){const d=db();d[row.user_id]=row.data;save(d);return{error:null}}};return q},
 channel(){return{on(){return this},subscribe(){return this},send(){},track(){},untrack(){},presenceState(){return{}}}},removeChannel(){}};
window.supabase={createClient:()=>client};})()"""
async def players(pg):return await pg.evaluate("()=>Object.values((JSON.parse(localStorage.mq_settings||'{}').guests)||{}).map(g=>g.name)")
async def add_player(pg,name):
    await pg.fill('#gName',name);await pg.click('[data-gg="2"]');await pg.click('[data-sx="girl"]');await pg.click('#gOk');await pg.wait_for_timeout(400)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context();await ctx.add_init_script(FAKE);pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.wait_for_timeout(900)
        await add_player(pg,'Ava')
        await pg.evaluate("async()=>{await syncSendCode('a@x.com');await syncVerify('a@x.com','123456')}");await pg.wait_for_timeout(500)
        print('A signed in, players',await players(pg),'| owner',await pg.evaluate("()=>localStorage.bb_owner"))
        # sign out through the settings UI (two steps)
        await pg.evaluate("()=>{document.querySelector('#acct').scrollIntoView()}")
        await pg.evaluate("()=>document.getElementById('acctOut').click()");await pg.wait_for_timeout(200)
        print('confirm shown',await pg.evaluate("()=>!!document.getElementById('acctOutYes')"))
        async with pg.expect_navigation(): await pg.evaluate("()=>document.getElementById('acctOutYes').click()")
        await pg.wait_for_timeout(900)
        print('after sign-out players',await players(pg),'| setup screen',await pg.is_visible('#gName'))
        await add_player(pg,'Bob')
        await pg.evaluate("async()=>{await syncVerify('b@x.com','1')}");await pg.wait_for_timeout(500)
        print('B signed in, players',await players(pg))
        async with pg.expect_navigation(): await pg.evaluate("async()=>{await syncSignOut()}")
        await pg.wait_for_timeout(900)
        await pg.evaluate("async()=>{await syncVerify('a@x.com','1')}");await pg.wait_for_timeout(1500)
        print('A again, players',await players(pg))
        # old device state: A's data left behind with an owner, someone else signs in -> replaced, not merged
        await pg.evaluate("()=>{localStorage.setItem('__fakeuser','null');localStorage.removeItem('bb-auth')}");await pg.reload();await pg.wait_for_timeout(900)
        try:
            async with pg.expect_navigation(timeout=4000): await pg.evaluate("async()=>{await syncVerify('b@x.com','1')}")
        except Exception: pass
        await pg.wait_for_timeout(1200)
        print('B on a device holding A data, players',await players(pg))
        print('cloud',await pg.evaluate("()=>Object.fromEntries(Object.entries(JSON.parse(localStorage.__fakecloud)).map(([k,v])=>[k,Object.values(v.keys.mq_settings.guests||{}).map(g=>g.name)]))"))
        print('errors',errs);await b.close()
if __name__=="__main__":asyncio.run(main())
