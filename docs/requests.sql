-- Subject request tickets from member families ("Request a subject" on /home and in the parent area). Safe to re-run.
-- Needs docs/membership.sql first. Only signed-in members can add a request; nobody can read them through the public API (read them in the Supabase dashboard).
create table if not exists public.bb_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  dev text not null check (dev ~ '^[a-z0-9]{6,40}$'),
  subject text not null check (char_length(subject) between 2 and 80),
  grade text check (grade is null or char_length(grade) <= 30),
  details text check (details is null or char_length(details) <= 1000),
  email text check (email is null or (char_length(email) <= 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  lang text check (lang in ('en','zh')),
  src text check (src in ('home','parent')),
  status text not null default 'new' check (status in ('new','planned','in_progress','done','declined')),
  note text
);
alter table public.bb_requests add column if not exists status text not null default 'new';
alter table public.bb_requests add column if not exists note text;
-- member requests are handled first: the function marks them from the caller's session (never from what the page says)
alter table public.bb_requests add column if not exists member boolean not null default false;
alter table public.bb_requests add column if not exists uid uuid;
alter table public.bb_requests enable row level security;
-- No direct access through the public API: requests go in only through bb_submit_request(), which returns the ticket number.
drop policy if exists "anyone can add a request" on public.bb_requests;
create or replace function public.bb_submit_request(p_dev text, p_subject text, p_grade text, p_details text, p_email text, p_lang text, p_src text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_uid uuid := auth.uid(); v_member boolean := false;
begin
  -- requesting a subject is a membership feature: the caller's session decides, never what the page says
  if v_uid is not null then
    select exists(select 1 from public.bb_members where uid = v_uid and status in ('active','trialing','past_due')) into v_member;
  end if;
  if not coalesce(v_member, false) then raise exception 'members_only'; end if;
  insert into public.bb_requests (dev, subject, grade, details, email, lang, src, uid, member)
  values (p_dev, btrim(p_subject), nullif(btrim(coalesce(p_grade,'')),''), nullif(btrim(coalesce(p_details,'')),''), nullif(btrim(coalesce(p_email,'')),''), p_lang, p_src, v_uid, coalesce(v_member, false))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.bb_submit_request(text,text,text,text,text,text,text) from public;
grant execute on function public.bb_submit_request(text,text,text,text,text,text,text) to anon, authenticated;
-- at most 5 requests per device per day, 200 a day in total
create or replace function public.bb_requests_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.bb_requests where dev = new.dev and created_at > now() - interval '1 day') >= 5 then
    raise exception 'too many requests today';
  end if;
  if (select count(*) from public.bb_requests where created_at > now() - interval '1 day') >= 200 then
    raise exception 'busy, try later';
  end if;
  return new;
end $$;
drop trigger if exists bb_requests_limit on public.bb_requests;
create trigger bb_requests_limit before insert on public.bb_requests for each row execute function public.bb_requests_limit();
-- Handy (tickets): update bb_requests set status = 'planned', note = '...' where id = 12;
--                  select id, created_at, member, status, subject, grade, details, email, lang, src from bb_requests order by member desc, created_at desc;
