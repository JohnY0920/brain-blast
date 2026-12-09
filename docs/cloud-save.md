# Cloud save (sign in)

A parent signs in with an email code (no password). All players, rounds, battles, unlocked buddies and per-player choices for that account are stored as one JSON row in `bb_progress`. Volume, mute, language and voice speed stay on each device.

## One-time Supabase setup

1. **SQL Editor**: run `docs/supabase.sql`.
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
