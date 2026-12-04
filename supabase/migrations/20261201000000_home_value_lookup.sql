-- Home value calculator: RentCast lookup counter, address cache, visitor limits.
-- Project: ab-ops. Written 2026-12-01 on branch feat/fsbo-calculator.
-- NOT APPLIED. The orchestrator reviews and applies it.
--
-- Row level security is on for all three tables with no policies, so only the
-- service role (server side, SUPABASE_SERVICE_ROLE_KEY) can read or write
-- them. The one public surface is home_lookup_usage_public(), which returns
-- the latest period's count and the cap, nothing else.

create table if not exists public.home_lookup_usage (
  period     text primary key,             -- billing period start, 'YYYY-MM-DD'
  used       integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.home_lookup_cache (
  address_key text primary key,            -- normalized address, uppercase
  payload     jsonb not null,              -- street names only, no owner data
  fetched_at  timestamptz not null,
  expires_at  timestamptz not null
);
create index if not exists home_lookup_cache_expires_idx on public.home_lookup_cache (expires_at);

create table if not exists public.home_lookup_visitor_day (
  visitor_hash text not null,              -- salted sha256 of IP or cookie id, never raw
  day          date not null,              -- America/Chicago calendar day
  count        integer not null default 0 check (count >= 0),
  primary key (visitor_hash, day)
);

alter table public.home_lookup_usage       enable row level security;
alter table public.home_lookup_cache       enable row level security;
alter table public.home_lookup_visitor_day enable row level security;

revoke all on public.home_lookup_usage, public.home_lookup_cache, public.home_lookup_visitor_day
  from anon, authenticated;

-- Atomic reservation: adds p_units only while the period stays at or under
-- p_cap. One statement, no read-then-write race. Returns the count after the
-- attempt and whether it was allowed.
create or replace function public.home_lookup_reserve(p_period text, p_units integer, p_cap integer)
returns table (allowed boolean, used integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
begin
  -- A request larger than the cap (or outside 1 to 5 units) is refused
  -- without touching the row, so a first insert can never exceed the cap.
  if p_units < 1 or p_units > 5 or p_units > p_cap then
    select h.used into v_used from public.home_lookup_usage h where h.period = p_period;
    return query select false, coalesce(v_used, 0);
    return;
  end if;

  insert into public.home_lookup_usage as u (period, used, updated_at)
  values (p_period, p_units, now())
  on conflict (period) do update
    set used = u.used + excluded.used, updated_at = now()
    where u.used + excluded.used <= p_cap
  returning u.used into v_used;

  if v_used is null then
    -- Refused: the period is at the cap.
    select h.used into v_used from public.home_lookup_usage h where h.period = p_period;
    return query select false, coalesce(v_used, 0);
  else
    return query select true, v_used;
  end if;
end;
$$;

-- Visitor limit: counts one lookup for every key only if every key is still
-- under p_limit for the day. Locks the rows so two tabs cannot both slip in.
create or replace function public.home_lookup_visitor_hit(p_keys text[], p_day date, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max integer;
begin
  insert into public.home_lookup_visitor_day (visitor_hash, day, count)
  select k, p_day, 0 from unnest(p_keys) as k
  on conflict (visitor_hash, day) do nothing;

  perform 1
  from public.home_lookup_visitor_day
  where day = p_day and visitor_hash = any (p_keys)
  for update;

  select max(count) into v_max
  from public.home_lookup_visitor_day
  where day = p_day and visitor_hash = any (p_keys);

  if v_max >= p_limit then
    return false;
  end if;

  update public.home_lookup_visitor_day
  set count = count + 1
  where day = p_day and visitor_hash = any (p_keys);
  return true;
end;
$$;

-- Public, read only: the latest period's count and the live-lookup cap.
-- Safe for the monitor and for alerts at 40 and 45. Nothing else is exposed.
create or replace function public.home_lookup_usage_public()
returns table (period text, used integer, cap integer)
language sql
stable
security definer
set search_path = public
as $$
  select u.period, u.used, 45 as cap
  from public.home_lookup_usage u
  order by u.period desc
  limit 1;
$$;

revoke all on function public.home_lookup_reserve(text, integer, integer) from public, anon, authenticated;
revoke all on function public.home_lookup_visitor_hit(text[], date, integer) from public, anon, authenticated;
revoke all on function public.home_lookup_usage_public() from public;
grant execute on function public.home_lookup_usage_public() to anon, authenticated;
grant execute on function public.home_lookup_reserve(text, integer, integer) to service_role;
grant execute on function public.home_lookup_visitor_hit(text[], date, integer) to service_role;
grant select, insert, update, delete on public.home_lookup_usage, public.home_lookup_cache, public.home_lookup_visitor_day to service_role;

-- Housekeeping (run on a schedule, optional): drop expired cache rows and
-- visitor counts older than 7 days.
-- delete from public.home_lookup_cache where expires_at < now();
-- delete from public.home_lookup_visitor_day where day < current_date - 7;
