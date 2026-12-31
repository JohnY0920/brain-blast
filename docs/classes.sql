-- Teacher classes (docs/classes.md). A teacher (any signed-in account) makes a class and gets a 6-letter code; a
-- signed-in family joins one child with the code and the app keeps a small music summary up to date for that child.
-- Tables have row-level security with no policies: everything goes through the security-definer functions below.
-- Deleting an account (bb_delete_me deletes the auth user) removes its classes and its children's class rows.

create table if not exists public.bb_classes (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  teacher uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);
create table if not exists public.bb_class_kids (
  code text not null references public.bb_classes(code) on delete cascade,
  uid uuid not null references auth.users(id) on delete cascade,
  kid text not null check (char_length(kid) between 1 and 40),
  name text not null check (char_length(name) between 1 and 40),
  summary jsonb not null default '{}'::jsonb check (pg_column_size(summary) < 6000),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (code, uid, kid)
);
alter table public.bb_classes enable row level security;
alter table public.bb_class_kids enable row level security;
revoke all on public.bb_classes, public.bb_class_kids from anon, authenticated;

-- teacher: make a class (at most 10 per teacher)
create or replace function public.bb_class_create(p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare c text; a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if char_length(coalesce(trim(p_name),'')) not between 1 and 60 then raise exception 'name'; end if;
  if (select count(*) from bb_classes where teacher = auth.uid()) >= 10 then raise exception 'too_many'; end if;
  loop
    c := '';
    for i in 1..6 loop c := c || substr(a, 1 + floor(random() * 32)::int, 1); end loop;
    exit when not exists (select 1 from bb_classes where code = c);
  end loop;
  insert into bb_classes(code, teacher, name) values (c, auth.uid(), trim(p_name));
  return c;
end $$;

create or replace function public.bb_class_list() returns table(code text, name text, created_at timestamptz, kids bigint)
language sql security definer set search_path = public stable as $$
  select c.code, c.name, c.created_at, (select count(*) from bb_class_kids k where k.code = c.code)
  from bb_classes c where c.teacher = auth.uid() order by c.created_at;
$$;

create or replace function public.bb_class_view(p_code text)
returns table(uid uuid, kid text, name text, summary jsonb, joined_at timestamptz, updated_at timestamptz)
language plpgsql security definer set search_path = public stable as $$
begin
  if not exists (select 1 from bb_classes c where c.code = upper(p_code) and c.teacher = auth.uid()) then raise exception 'not_yours'; end if;
  return query select k.uid, k.kid, k.name, k.summary, k.joined_at, k.updated_at from bb_class_kids k where k.code = upper(p_code) order by lower(k.name);
end $$;

create or replace function public.bb_class_remove(p_code text, p_uid uuid, p_kid text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from bb_classes c where c.code = upper(p_code) and c.teacher = auth.uid()) then raise exception 'not_yours'; end if;
  delete from bb_class_kids where code = upper(p_code) and uid = p_uid and kid = p_kid;
end $$;

create or replace function public.bb_class_rename(p_code text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(trim(p_name),'')) not between 1 and 60 then raise exception 'name'; end if;
  update bb_classes set name = trim(p_name) where code = upper(p_code) and teacher = auth.uid();
  if not found then raise exception 'not_yours'; end if;
end $$;

create or replace function public.bb_class_delete(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from bb_classes where code = upper(p_code) and teacher = auth.uid();
  if not found then raise exception 'not_yours'; end if;
end $$;

-- family: look a code up before joining (class name only)
create or replace function public.bb_class_info(p_code text) returns text
language plpgsql security definer set search_path = public stable as $$
declare n text;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  select name into n from bb_classes where code = upper(trim(p_code));
  if n is null then raise exception 'no_class'; end if;
  return n;
end $$;

create or replace function public.bb_class_join(p_code text, p_kid text, p_name text, p_summary jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare n text; c text := upper(trim(p_code));
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  select name into n from bb_classes where code = c;
  if n is null then raise exception 'no_class'; end if;
  if (select count(*) from bb_class_kids where code = c) >= 200 then raise exception 'class_full'; end if;
  if (select count(*) from bb_class_kids where uid = auth.uid()) >= 20 then raise exception 'too_many'; end if;
  insert into bb_class_kids(code, uid, kid, name, summary) values (c, auth.uid(), p_kid, p_name, coalesce(p_summary, '{}'::jsonb))
  on conflict (code, uid, kid) do update set name = excluded.name, summary = excluded.summary, updated_at = now();
  return n;
end $$;

-- family: refresh one child's summary in every class it is in; returns how many classes were updated
create or replace function public.bb_class_push(p_kid text, p_name text, p_summary jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  update bb_class_kids set name = p_name, summary = coalesce(p_summary, '{}'::jsonb), updated_at = now()
  where uid = auth.uid() and kid = p_kid;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.bb_class_leave(p_code text, p_kid text) returns void
language sql security definer set search_path = public as $$
  delete from bb_class_kids where code = upper(p_code) and uid = auth.uid() and kid = p_kid;
$$;

create or replace function public.bb_class_mine() returns table(code text, name text, kid text)
language sql security definer set search_path = public stable as $$
  select k.code, c.name, k.kid from bb_class_kids k join bb_classes c on c.code = k.code where k.uid = auth.uid() order by k.joined_at;
$$;

do $$ declare f text; begin
  foreach f in array array['bb_class_create(text)','bb_class_list()','bb_class_view(text)','bb_class_remove(text,uuid,text)',
    'bb_class_rename(text,text)','bb_class_delete(text)','bb_class_info(text)','bb_class_join(text,text,text,jsonb)',
    'bb_class_push(text,text,jsonb)','bb_class_leave(text,text)','bb_class_mine()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
