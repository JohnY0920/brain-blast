-- Brain Blast cloud save. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- One row per signed-in account; each account can only see and change its own row.
create table if not exists public.bb_progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.bb_progress enable row level security;

drop policy if exists "read own progress"   on public.bb_progress;
drop policy if exists "insert own progress" on public.bb_progress;
drop policy if exists "update own progress" on public.bb_progress;
drop policy if exists "delete own progress" on public.bb_progress;

create policy "read own progress"   on public.bb_progress for select to authenticated using (auth.uid() = user_id);
create policy "insert own progress" on public.bb_progress for insert to authenticated with check (auth.uid() = user_id);
create policy "update own progress" on public.bb_progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own progress" on public.bb_progress for delete to authenticated using (auth.uid() = user_id);

-- keep rows a sane size (about 2 MB)
alter table public.bb_progress drop constraint if exists bb_progress_size;
alter table public.bb_progress add constraint bb_progress_size check (pg_column_size(data) < 2000000);
