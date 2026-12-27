-- Brain Blast anonymous usage stats. Run once in Supabase → SQL Editor.
-- One row per visit: a random device id (not linked to any account), start/end time, active seconds and counts.
-- No names, emails or account ids. The app can only INSERT; nobody can read rows through the API.
-- You read them in the SQL Editor (it bypasses row level security).

create table if not exists public.bb_sessions (
  id bigint generated always as identity primary key,
  dev text not null check (char_length(dev) between 2 and 40),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  active_secs int not null check (active_secs between 0 and 43200),
  kids smallint check (kids between 0 and 20),
  signed_in boolean,
  lang text check (char_length(lang) <= 8),
  rounds smallint check (rounds between 0 and 2000),
  battles smallint check (battles between 0 and 2000),
  dungeons smallint check (dungeons between 0 and 2000),
  online smallint check (online between 0 and 2000),
  app text check (char_length(app) <= 16),
  created_at timestamptz not null default now()
);
alter table public.bb_sessions enable row level security;
drop policy if exists "anyone can add a visit" on public.bb_sessions;
create policy "anyone can add a visit" on public.bb_sessions for insert to anon, authenticated
  with check (ended_at >= started_at and ended_at <= now() + interval '5 minutes' and started_at > now() - interval '2 days');
create index if not exists bb_sessions_started on public.bb_sessions (started_at);
-- where the device first came from: ?src=<tag> on any link (xhs, wechat, teacher…), or 'ref' for an invite link; no ids
alter table public.bb_sessions add column if not exists src text check (src ~ '^[a-z0-9_-]{1,24}$');

-- New devices by first source, last 30 days
-- select coalesce(src,'direct') src, count(distinct dev) from bb_sessions where started_at > now() - interval '30 days' group by 1 order by 2 desc;

-- ===== Handy queries (times in Toronto time) =====

-- Daily active devices, visits and play time, last 30 days
-- select (started_at at time zone 'America/Toronto')::date as day,
--        count(distinct dev) as devices, count(*) as visits,
--        round(sum(active_secs)/60.0) as minutes, round(avg(active_secs)/60.0,1) as avg_min_per_visit
-- from bb_sessions where started_at > now() - interval '30 days' group by 1 order by 1 desc;

-- Weekly / monthly active devices
-- select count(distinct dev) filter (where started_at > now() - interval '7 days') as wau,
--        count(distinct dev) filter (where started_at > now() - interval '30 days') as mau from bb_sessions;

-- When people play: minutes by hour of day, last 30 days
-- select extract(hour from started_at at time zone 'America/Toronto') as hour, round(sum(active_secs)/60.0) as minutes, count(*) as visits
-- from bb_sessions where started_at > now() - interval '30 days' group by 1 order by 1;

-- What they play: rounds, battles, dungeon raids, online games per day
-- select (started_at at time zone 'America/Toronto')::date as day, sum(rounds) rounds, sum(battles) battles, sum(dungeons) dungeons, sum(online) online
-- from bb_sessions group by 1 order by 1 desc limit 30;

-- Returning devices: how many devices came back on 2+ different days in the last 30 days
-- select count(*) from (select dev from bb_sessions where started_at > now() - interval '30 days'
--   group by dev having count(distinct (started_at at time zone 'America/Toronto')::date) >= 2) t;
