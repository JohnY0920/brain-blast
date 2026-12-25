-- Brain Blast world boss. Run once in Supabase → SQL Editor (after analytics.sql or on its own).
-- Every attack run adds one row: the ISO week, a random device id (the same anonymous id as the stats; no names,
-- emails or account ids) and the damage. The app can only INSERT rows and read the week's total through
-- bb_world_total(); nobody can list rows through the API.

create table if not exists public.bb_world_hits (
  id bigint generated always as identity primary key,
  week text not null check (week ~ '^[0-9]{4}-W[0-9]{2}$'),
  dev text not null check (char_length(dev) between 2 and 40),
  dmg int not null check (dmg between 1 and 800),
  created_at timestamptz not null default now()
);
alter table public.bb_world_hits enable row level security;
create index if not exists bb_world_hits_week on public.bb_world_hits (week);
create index if not exists bb_world_hits_dev on public.bb_world_hits (dev, created_at);

-- Limits, because anyone can insert: at most 20 runs per device per day (a family can have several children on
-- one device), 80 per device per week, and 300 runs per minute from everyone together, so a script that keeps
-- changing its device id still cannot pile up damage quickly. Safe to re-run (create or replace).
create or replace function public.bb_world_hits_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- only this ISO week (UTC) or the one just before it (a run that started before Monday 00:00 UTC)
  if new.week not in (to_char(now() at time zone 'utc', 'IYYY-"W"IW'), to_char((now() at time zone 'utc') - interval '7 days', 'IYYY-"W"IW')) then
    raise exception 'wrong week';
  end if;
  if (select count(*) from public.bb_world_hits where dev = new.dev and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many runs today';
  end if;
  if (select count(*) from public.bb_world_hits where dev = new.dev and week = new.week) >= 80 then
    raise exception 'too many runs this week';
  end if;
  if (select count(*) from public.bb_world_hits where created_at > now() - interval '1 minute') >= 300 then
    raise exception 'busy, try later';
  end if;
  return new;
end $$;
create index if not exists bb_world_hits_created on public.bb_world_hits (created_at);
drop trigger if exists bb_world_hits_limit on public.bb_world_hits;
create trigger bb_world_hits_limit before insert on public.bb_world_hits for each row execute function public.bb_world_hits_limit();

drop policy if exists "anyone can add a hit" on public.bb_world_hits;
create policy "anyone can add a hit" on public.bb_world_hits for insert to anon, authenticated with check (true);

-- the week's total damage and number of devices that attacked
create or replace function public.bb_world_total(w text) returns table (dmg bigint, players bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(sum(h.dmg), 0)::bigint, count(distinct h.dev)::bigint from public.bb_world_hits h where h.week = w
$$;
revoke all on function public.bb_world_total(text) from public;
grant execute on function public.bb_world_total(text) to anon, authenticated;

-- Handy queries
-- select week, sum(dmg) as total, count(distinct dev) as devices, count(*) as runs from bb_world_hits group by 1 order by 1 desc;
