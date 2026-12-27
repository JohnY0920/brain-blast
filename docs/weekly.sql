-- Weekly email report for member families (docs/parent.md "Weekly email"). Needs docs/membership.sql. Safe to re-run.
-- Parents switch it on in the parent area (bb_set_weekly). Once a week the Vercel cron job /api/weekly asks for the
-- families to email (bb_weekly_batch) with the shared secret MEMBER_SYNC_SECRET, builds each report from that family's
-- cloud save and marks it sent (bb_weekly_server). No Supabase service key is used.
alter table public.bb_members add column if not exists weekly boolean not null default false;
alter table public.bb_members add column if not exists weekly_sent timestamptz;
alter table public.bb_members add column if not exists weekly_lang text not null default 'en' check (weekly_lang in ('en','zh'));

-- a signed-in member switches their own weekly email on or off (and its language); returns the new setting
drop function if exists public.bb_set_weekly(boolean);
create or replace function public.bb_set_weekly(p_on boolean, p_lang text default 'en') returns boolean
language plpgsql security definer set search_path = public as $$
declare v boolean;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  update public.bb_members set weekly = coalesce(p_on, false), weekly_lang = case when p_lang = 'zh' then 'zh' else 'en' end, updated_at = now()
   where uid = auth.uid() and (status in ('active','trialing','past_due') or not coalesce(p_on, false))
   returning weekly into v;
  if v is null then raise exception 'not_member'; end if;
  return v;
end $$;
revoke all on function public.bb_set_weekly(boolean, text) from public, anon;
grant execute on function public.bb_set_weekly(boolean, text) to authenticated;

-- families due a report: member, switched on, not sent in the last 6 days; with the account email and the cloud save
drop function if exists public.bb_weekly_batch(text, int);
create or replace function public.bb_weekly_batch(p_secret text, p_limit int default 200)
returns table (uid uuid, email text, lang text, data jsonb)
language plpgsql security definer set search_path = public, auth as $$
begin
  if p_secret is null or p_secret <> (select v from public.bb_private where k = 'member_sync_secret') then
    raise exception 'not allowed';
  end if;
  return query
    select m.uid, u.email::text, m.weekly_lang, coalesce(p.data, '{}'::jsonb)
      from public.bb_members m
      join auth.users u on u.id = m.uid
      left join public.bb_progress p on p.user_id = m.uid
     where m.weekly and m.status in ('active','trialing','past_due') and u.email is not null
       and (m.weekly_sent is null or m.weekly_sent < now() - interval '6 days')
     order by m.weekly_sent nulls first
     limit greatest(1, least(coalesce(p_limit, 200), 500));
end $$;
revoke all on function public.bb_weekly_batch(text, int) from public;
grant execute on function public.bb_weekly_batch(text, int) to anon, authenticated;

-- the server marks a report sent ('sent') or switches the email off from the unsubscribe link ('off')
create or replace function public.bb_weekly_server(p_secret text, p_uid uuid, p_what text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or p_secret <> (select v from public.bb_private where k = 'member_sync_secret') then
    raise exception 'not allowed';
  end if;
  if p_what = 'sent' then update public.bb_members set weekly_sent = now() where uid = p_uid;
  elsif p_what = 'off' then update public.bb_members set weekly = false, updated_at = now() where uid = p_uid;
  else raise exception 'bad action'; end if;
end $$;
revoke all on function public.bb_weekly_server(text, uuid, text) from public;
grant execute on function public.bb_weekly_server(text, uuid, text) to anon, authenticated;
