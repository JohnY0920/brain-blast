-- Family membership (Stripe Billing). Safe to re-run. Spec: docs/membership.md.
-- One row per family account. Parents read their own row; only the Stripe webhook (api/stripe-webhook.js) writes,
-- through bb_member_set, which checks a shared secret kept in bb_private (no Supabase service key needed).
create extension if not exists pgcrypto;
create table if not exists public.bb_members (
  uid uuid primary key references auth.users(id) on delete cascade,
  customer text unique,
  subscription text,
  status text not null default 'none',   -- none, trialing, active, past_due, canceled, unpaid, incomplete, incomplete_expired, paused
  price text,
  interval text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  trial_end timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.bb_members enable row level security;
drop policy if exists "read own membership" on public.bb_members;
create policy "read own membership" on public.bb_members for select to authenticated using (uid = auth.uid());

-- Private settings: RLS on and no policies, so the public API cannot read them.
create table if not exists public.bb_private (k text primary key, v text not null);
alter table public.bb_private enable row level security;
insert into public.bb_private (k, v) values ('member_sync_secret', encode(gen_random_bytes(24), 'hex')) on conflict (k) do nothing;

create or replace function public.bb_member_set(p_secret text, p_uid uuid, p_customer text, p_subscription text, p_status text,
  p_price text, p_interval text, p_period_end bigint, p_cancel boolean, p_trial_end bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or p_secret <> (select v from public.bb_private where k = 'member_sync_secret') then
    raise exception 'not allowed';
  end if;
  -- 'gone': the stored Stripe customer does not exist in this Stripe account (test-mode ids after going live, or deleted)
  if p_status = 'gone' then
    update public.bb_members set customer = null, subscription = null, status = 'none', price = null, interval = null,
      current_period_end = null, cancel_at_period_end = false, trial_end = null, updated_at = now() where uid = p_uid;
    return;
  end if;
  insert into public.bb_members as m (uid, customer, subscription, status, price, interval, current_period_end, cancel_at_period_end, trial_end, updated_at)
  values (p_uid, p_customer, p_subscription, coalesce(p_status, 'none'), p_price, p_interval,
          case when p_period_end is null then null else to_timestamp(p_period_end) end, coalesce(p_cancel, false),
          case when p_trial_end is null then null else to_timestamp(p_trial_end) end, now())
  on conflict (uid) do update set
    customer = coalesce(excluded.customer, m.customer),
    subscription = coalesce(excluded.subscription, m.subscription),
    -- a row with a subscription keeps its Stripe status until Stripe reports another one for that subscription
    status = case when excluded.subscription is null and m.subscription is not null then m.status else excluded.status end,
    price = coalesce(excluded.price, m.price),
    interval = coalesce(excluded.interval, m.interval),
    current_period_end = coalesce(excluded.current_period_end, m.current_period_end),
    cancel_at_period_end = case when excluded.subscription is null then m.cancel_at_period_end else excluded.cancel_at_period_end end,
    trial_end = coalesce(excluded.trial_end, m.trial_end),
    updated_at = now();
end $$;
revoke all on function public.bb_member_set(text, uuid, text, text, text, text, text, bigint, boolean, bigint) from public;
grant execute on function public.bb_member_set(text, uuid, text, text, text, text, text, bigint, boolean, bigint) to anon, authenticated;

create or replace function public.bb_my_membership() returns setof public.bb_members
language sql security definer set search_path = public stable as $$
  select * from public.bb_members where uid = auth.uid();
$$;
revoke all on function public.bb_my_membership() from public, anon;
grant execute on function public.bb_my_membership() to authenticated;

-- Copy this value into Vercel as MEMBER_SYNC_SECRET:
select v as member_sync_secret from public.bb_private where k = 'member_sync_secret';
