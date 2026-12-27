-- Invite links and the referral reward (docs/membership.md "Invites"). Needs docs/membership.sql. Safe to re-run.
-- Every signed-in family gets one invite code (bb_my_ref_code). When a family that came through a code makes its first
-- payment, the Stripe webhook records the pair (bb_ref_record) and gives both families one month of credit on their Stripe
-- customer; a referrer with no Stripe customer yet gets it at their own first checkout (bb_ref_pending). Server calls use
-- the shared secret MEMBER_SYNC_SECRET (no service key). Rows are never readable through the API.
create table if not exists public.bb_ref_codes (
  uid uuid primary key references auth.users on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{6,10}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.bb_referrals (
  referred uuid primary key references auth.users on delete cascade,
  referrer uuid not null references auth.users on delete cascade,
  code text not null,
  created_at timestamptz not null default now(),
  referred_credited boolean not null default false,
  referrer_credited boolean not null default false,
  check (referred <> referrer)
);
alter table public.bb_ref_codes enable row level security;
alter table public.bb_referrals enable row level security;
create index if not exists bb_referrals_referrer on public.bb_referrals (referrer);

-- the signed-in family's code (made on first call) and how many invited families have paid
create or replace function public.bb_my_ref_code() returns table (code text, joined int)
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text; i int := 0;
begin
  if v_uid is null then raise exception 'sign_in'; end if;
  select c.code into v_code from public.bb_ref_codes c where c.uid = v_uid;
  while v_code is null and i < 8 loop
    v_code := translate(upper(substr(encode(extensions.gen_random_bytes(8), 'base64'), 1, 7)), '01OIL+/=', '23456789');
    begin
      insert into public.bb_ref_codes (uid, code) values (v_uid, v_code);
    exception when unique_violation then v_code := null; i := i + 1;
    end;
  end loop;
  return query select v_code, (select count(*)::int from public.bb_referrals r where r.referrer = v_uid and r.referred_credited);
end $$;
revoke all on function public.bb_my_ref_code() from public, anon;
grant execute on function public.bb_my_ref_code() to authenticated;

-- server: record that p_referred joined through p_code (first code wins) and return what is still to be credited
create or replace function public.bb_ref_record(p_secret text, p_code text, p_referred uuid)
returns table (referrer uuid, referrer_customer text, referred_credited boolean, referrer_credited boolean)
language plpgsql security definer set search_path = public as $$
declare v_ref uuid;
begin
  if p_secret is null or p_secret <> (select v from public.bb_private where k = 'member_sync_secret') then raise exception 'not allowed'; end if;
  select c.uid into v_ref from public.bb_ref_codes c where c.code = upper(btrim(coalesce(p_code, '')));
  if v_ref is not null and v_ref <> p_referred then
    insert into public.bb_referrals (referred, referrer, code) values (p_referred, v_ref, upper(btrim(p_code))) on conflict (referred) do nothing;
  end if;
  return query select r.referrer, m.customer, r.referred_credited, r.referrer_credited
    from public.bb_referrals r left join public.bb_members m on m.uid = r.referrer where r.referred = p_referred;
end $$;
revoke all on function public.bb_ref_record(text, text, uuid) from public;
grant execute on function public.bb_ref_record(text, text, uuid) to anon, authenticated;

-- server: mark one side of a referral as credited ('referred' or 'referrer')
create or replace function public.bb_ref_mark(p_secret text, p_referred uuid, p_who text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or p_secret <> (select v from public.bb_private where k = 'member_sync_secret') then raise exception 'not allowed'; end if;
  if p_who = 'referred' then update public.bb_referrals set referred_credited = true where referred = p_referred;
  elsif p_who = 'referrer' then update public.bb_referrals set referrer_credited = true where referred = p_referred;
  else raise exception 'bad who'; end if;
end $$;
revoke all on function public.bb_ref_mark(text, uuid, text) from public;
grant execute on function public.bb_ref_mark(text, uuid, text) to anon, authenticated;

-- server: families p_uid invited who have paid but whose month for p_uid is still owed (credited at p_uid's checkout)
create or replace function public.bb_ref_pending(p_secret text, p_uid uuid) returns table (referred uuid)
language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or p_secret <> (select v from public.bb_private where k = 'member_sync_secret') then raise exception 'not allowed'; end if;
  return query select r.referred from public.bb_referrals r where r.referrer = p_uid and r.referred_credited and not r.referrer_credited;
end $$;
revoke all on function public.bb_ref_pending(text, uuid) from public;
grant execute on function public.bb_ref_pending(text, uuid) to anon, authenticated;
