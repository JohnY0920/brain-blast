"""Cloud sign-in code reminder, against the fake Supabase client from e2e_account.py.
A sent code survives a reload (phones often reload after switching to the mail app), the home hint points back
to it, "Send code" for the same email within 60 s does not send again, and signing in clears the reminder."""
import asyncio,os
from playwright.async_api import async_playwright
from e2e_account import FAKE,add_player
U=os.environ.get('BB_URL','http://localhost:5173/')
FAKE2=FAKE.replace("async signInWithOtp(){return{error:null}}","async signInWithOtp(){localStorage.setItem('__sends',String(+(localStorage.getItem('__sends')||0)+1));return{error:null}}")
assert FAKE2!=FAKE
sends=lambda pg:pg.evaluate("()=>+(localStorage.getItem('__sends')||0)")
async def open_set(pg):
    await pg.click('#cloudHint');await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as p:
        exe=os.environ.get('CHROME_PATH');b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844});await ctx.add_init_script(FAKE2);pg=await ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.wait_for_timeout(900);await add_player(pg,'Ava')
        await open_set(pg)
        await pg.fill('#acctEmail','mom@x.com');await pg.click('#acctSend');await pg.wait_for_timeout(400)
        note=await pg.inner_text('#acct .otpnote');print('note:',note.replace('\n',' | '));assert 'Code sent' in note and 'mom@x.com' in note
        assert await pg.is_disabled('#acctResend');print('resend:',await pg.inner_text('#acctResend'))
        await pg.screenshot(path='/tmp/signin_code.png')
        # coming back from the mail app: the page reloads
        await pg.reload();await pg.wait_for_timeout(900)
        hint=await pg.inner_text('#cloudHint');print('home hint:',hint);assert 'code was emailed' in hint
        await open_set(pg);assert await pg.is_visible('#acctCode');print('after reload: code step, focused',await pg.evaluate("()=>document.activeElement.id"))
        # tapping "Send code" again for the same email within 60 s does not send again
        n=await sends(pg);await pg.click('#acctBack');await pg.fill('#acctEmail','mom@x.com')
        await pg.evaluate("()=>localStorage.setItem('bb_otp',JSON.stringify({email:'mom@x.com',ts:Date.now()}))")
        await pg.click('#acctSend');await pg.wait_for_timeout(300)
        msg=await pg.inner_text('#acct .acctmsg');print('same email again:',msg);assert await sends(pg)==n and 'just sent' in msg
        # after the wait the resend button works
        await pg.evaluate("()=>localStorage.setItem('bb_otp',JSON.stringify({email:'mom@x.com',ts:Date.now()-61e3}))");await pg.wait_for_timeout(1200)
        assert not await pg.is_disabled('#acctResend');await pg.click('#acctResend');await pg.wait_for_timeout(300)
        print('resent:',await pg.inner_text('#acct .acctmsg'));assert await sends(pg)==n+1
        # old reminders expire after an hour
        await pg.evaluate("()=>localStorage.setItem('bb_otp',JSON.stringify({email:'mom@x.com',ts:Date.now()-37e5}))");await pg.reload();await pg.wait_for_timeout(900)
        assert 'only in this browser' in await pg.inner_text('#cloudHint');print('expired reminder: normal hint')
        # sign in clears it
        await pg.evaluate("()=>localStorage.setItem('bb_otp',JSON.stringify({email:'mom@x.com',ts:Date.now()}))");await pg.reload();await pg.wait_for_timeout(900)
        await open_set(pg);await pg.fill('#acctCode','123456');await pg.click('#acctVerify');await pg.wait_for_timeout(800)
        print('signed in:',await pg.inner_text('#acct b'),'| reminder',await pg.evaluate("()=>localStorage.getItem('bb_otp')"))
        assert await pg.evaluate("()=>localStorage.getItem('bb_otp')") is None
        print('errors',errs);await b.close()
asyncio.run(main())
