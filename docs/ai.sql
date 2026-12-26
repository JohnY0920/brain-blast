-- AI practice topics: one row per generation, for the monthly budget and the per-family daily limit (api/gen.js).
-- Safe to re-run. Rows are written by the server with the parent's own session, so RLS ties each row to its account.
create table if not exists public.bb_ai_usage (
  id bigint generated always as identity primary key,
  uid uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  cost numeric(10,5) not null default 0 check (cost >= 0 and cost < 5),
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  n int not null default 0
);
alter table public.bb_ai_usage enable row level security;
drop policy if exists "add own usage" on public.bb_ai_usage;
create policy "add own usage" on public.bb_ai_usage for insert to authenticated with check (uid = auth.uid());
drop policy if exists "read own usage" on public.bb_ai_usage;
create policy "read own usage" on public.bb_ai_usage for select to authenticated using (uid = auth.uid());

-- Total cost this calendar month (UTC), all families together.
create or replace function public.bb_ai_month_total() returns numeric
language sql security definer set search_path = public stable as $$
  select coalesce(sum(cost), 0) from public.bb_ai_usage where created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
$$;
-- How many sets this family made today (UTC).
create or replace function public.bb_ai_my_today() returns int
language sql security definer set search_path = public stable as $$
  select count(*)::int from public.bb_ai_usage where uid = auth.uid() and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
$$;
revoke all on function public.bb_ai_month_total() from public, anon;
revoke all on function public.bb_ai_my_today() from public, anon;
grant execute on function public.bb_ai_month_total() to authenticated;
grant execute on function public.bb_ai_my_today() to authenticated;
-- Handy: select date_trunc('day', created_at) d, count(*), sum(cost) from bb_ai_usage group by 1 order by 1 desc;
