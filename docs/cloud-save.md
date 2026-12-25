# Cloud save (sign in)

A parent signs in with an email code (no password). All players, rounds, battles, unlocked buddies and per-player choices for that account are stored as one JSON row in `bb_progress`. Volume, mute, language and voice speed stay on each device.

## One-time Supabase setup

1. **SQL Editor**: run `docs/supabase.sql` (re-run it after updates: it also adds `bb_delete_me()`, used by "Delete all data" in the parent area; safe to run again).
2. **Authentication → Sign In / Providers → Email**: Email enabled. "Confirm email" can stay on.
3. **Authentication → Emails → Templates**: in both **Magic Link** and **Confirm signup**, put the code in the body, for example:
   `<h2>Your Brain Blast code</h2><p>Enter this code in Brain Blast: <b>{{ .Token }}</b></p><p>It works for 1 hour.</p>`
   (The app asks for the number code, 6 to 10 digits as set in Auth → Email → OTP length; it does not use the link.)
4. **Authentication → URL Configuration**: Site URL `https://brainblast.online`.
5. **Email sending limits**: Supabase's built-in email sender is for testing. It only delivers to members of your Supabase organisation and sends a few emails an hour. Before other families sign up, add a custom SMTP sender (Authentication → Emails → SMTP Settings), for example Resend, Postmark or Amazon SES.

## How syncing works (`src/sync.js`)

- Signing in merges this device with the account: rounds and battles joined by id, players joined by id (deleted players are remembered in `settings.removed` so they do not come back), unlocked buddies joined, otherwise this device's value wins.
- After any save the app pushes within about 4 seconds (pull → merge → upsert), and right away when the tab is hidden.
- On start, a device that has signed in before loads the Supabase client, restores the session and pulls.
- Not signed in: everything works as before, saved in this browser only; the home screen shows a reminder.

## Testing

A mock of the Supabase client stands in for Supabase: two browser contexts sign in to the same account, players and rounds merge, and wiping one browser's data then reloading restores it.

## Signing out and switching accounts on one device

- After a successful sync the device remembers whose data it holds (`bb_owner` = the account id).
- **Sign out** asks for confirmation, saves to the cloud first, then removes every synced key (`SYNC_KEYS`) and `bb_owner` from the device and reloads, so the next person starts fresh. If the save fails (offline), it stays signed in and says so; nothing is lost.
- **Signing in** with data on the device:
  - no `bb_owner` (played as a guest before signing in): guest progress is merged into the account, as before;
  - `bb_owner` is another account: the device data is replaced by this account's cloud data, never merged into it.
- Test: `tests/e2e_account.py` (uses a fake Supabase client stored in localStorage).

## Code emails landing in junk

Supabase's built-in mailer sends from a shared address, has a low hourly limit and is meant for testing, so mail providers often file it as junk. The fix is custom SMTP on your own domain. Step by step with Resend (free tier is plenty for a family app; Brevo or Postmark work the same way):

1. **Resend account**: sign up at resend.com.
2. **Add the domain**: Resend → Domains → Add `brainblast.online`. Resend shows DNS records (an SPF `TXT`, a DKIM `TXT`/`CNAME`, and an `MX` for the bounce subdomain).
3. **DNS**: add those records exactly as shown at the place that runs the brainblast.online DNS (the registrar or Vercel → Domains → DNS records). Also add a DMARC record: `TXT` name `_dmarc`, value `v=DMARC1; p=none;`. Wait until Resend shows the domain as **Verified** (minutes to a few hours). Sending fails until then.
4. **API key**: Resend → API Keys → create one with "Sending access". Keep it only in Supabase; never put it in this repo.
5. **Supabase**: Authentication → Emails → SMTP Settings → Enable custom SMTP:

| Field | Value |
|---|---|
| Sender email | `login@brainblast.online` |
| Sender name | `Brain Blast` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | the Resend API key |

   (Resend also offers a one-click Supabase integration that fills these in.)
6. **Email template**: Authentication → Emails → Templates → **Magic Link** (the app signs in with a 6-digit code, `signInWithOtp` + `verifyOtp`, which uses this template). Subject: `Your Brain Blast code: {{ .Token }}`. Body: paste `docs/email-code-template.html`. It shows only the code, in English and Chinese, with no links, which also helps with spam filters.
7. **Rate limit**: Authentication → Rate Limits → raise "emails per hour" from the default (custom SMTP allows it).
8. **Test**: sign out, sign in with a Gmail and an Outlook address, and check the mail lands in the inbox. If it still goes to junk once, mark it "Not junk".

## Sign-in code reminder

Phones often reload the page after a switch to the mail app, which used to drop the parent back on the email step;
tapping "Send code" again then made the first code stop working. Now:

- After a code is sent, the device remembers the email and the time for an hour (`localStorage.bb_otp`, never synced).
  On reload the account box opens on "Enter the code", and the home hint says a code was emailed (tap goes straight to the code box).
- The code step explains the two steps and says not to tap "Send code" again.
- "Send a new code" waits 60 s; "Send code" for the same email inside those 60 s goes to the code step without sending.
- Signing in or "Use a different email" clears the reminder.
- Test: `tests/e2e_signin.py`.
