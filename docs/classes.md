# Teacher classes

Teachers are free; families pay as usual. A teacher makes a class at `/teach/` and sends its 6-character code to
parents. A parent who is signed in to cloud save joins one child at a time in the parent area (Settings → Teacher
class). The teacher then sees a small music summary for each child.

## Data
SQL: `docs/classes.sql` (tables `bb_classes`, `bb_class_kids`; row-level security with no policies; every read and
write goes through security-definer functions that check `auth.uid()`). Deleting an account deletes its classes and its
children's class rows (foreign keys to `auth.users` with `on delete cascade`).

| Function | Who | What |
|---|---|---|
| `bb_class_create(name)` | teacher | new class, returns the code (letters and digits without I, O, 0, 1); at most 10 per teacher |
| `bb_class_list()` | teacher | own classes with student counts |
| `bb_class_view(code)` | teacher | the students of one own class: uid, kid, name, summary, joined, updated |
| `bb_class_remove(code, uid, kid)`, `bb_class_rename`, `bb_class_delete` | teacher | manage own classes |
| `bb_class_info(code)` | family | class name for a code (shown before joining) |
| `bb_class_join(code, kid, name, summary)` | family | join one child; at most 200 children per class, 20 class rows per family |
| `bb_class_push(kid, name, summary)` | family | refresh that child's row in every class it is in |
| `bb_class_leave(code, kid)`, `bb_class_mine()` | family | leave; list own class rows |

The summary (`clsSummary` in `src/app.html`, under 6 KB): `{v:1, at, days:{date:minutes} (last 14 days of the practice
log), goal, streak, exam:{date, rcm}|null, subj:{theory|ear|sight|piano:{lv (app level), n (rounds in 14 days), acc
(% right in 14 days)}}, last (date of the last round)}`. Nothing else is shared: no mistakes, other subjects, email or
play time. The child's name is the player name.

## App (parent area → Settings → Teacher class)
Not signed in: a line saying to sign in to cloud save first. Signed in: the child's classes with Leave (tap twice), and
a code box → Find class (`bb_class_info`) → a panel naming the class and listing what the teacher will see → Join.
`clsPush(kid)` sends the summary after each round (at most every 2 minutes per child), right after a practice check-in,
and once for every child a few seconds after sign-in. The child's classes are cached in `bb_cls` (this device only).

## Teacher page (`public/teach/index.html`)
Plain `fetch` to Supabase: email code sign-in (`/auth/v1/otp`, `/auth/v1/verify`, refresh with the refresh token),
session in `bb-teach-auth` (separate from the family cloud save session `bb-auth`). Lists classes, makes one, and shows
a class: the code, a ready-to-copy message for parents (EN/中文, link `/rcm/?src=teacher`), and a table per student:
practice minutes and days in the last 7 days with bars (green on goal days), streak, exam level and days left, level and
14-day accuracy (rounds) per music subject, last update, Remove (tap twice). Rename and delete the class.
Not indexed (`noindex`); linked from the FAQ on `/rcm/`.

Tests: `tests/e2e_classes.py` (teacher page against a faked Supabase; the parent flow with `window.bbRpc` faked).
