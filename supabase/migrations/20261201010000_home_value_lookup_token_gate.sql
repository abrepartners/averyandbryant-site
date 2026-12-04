-- Lookup gate: the server uses the publishable key for PostgREST and supplies
-- a separate private token to these wrappers. Only its SHA-256 hash is stored.
-- The operator sets the singleton config row; no token is seeded here.
-- Tables remain private. The existing public usage count needs no token.

create table if not exists public.home_lookup_config (
  id integer primary key default 1 check (id = 1),
  token_sha256 text not null
);
alter table public.home_lookup_config enable row level security;
revoke all on public.home_lookup_config from public, anon, authenticated;

create or replace function public.home_lookup_token_ok(p_token text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.home_lookup_config
    where encode(sha256(convert_to(p_token, 'UTF8')), 'hex') = token_sha256
  );
$$;

create or replace function public.home_lookup_reserve_t(p_token text, p_period text, p_units integer, p_cap integer)
returns table (allowed boolean, used integer)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.home_lookup_token_ok(p_token) then
    raise exception 'lookup token rejected';
  end if;
  return query select * from public.home_lookup_reserve(p_period, p_units, p_cap);
end;
$$;

create or replace function public.home_lookup_visitor_hit_t(p_token text, p_keys text[], p_day date, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.home_lookup_token_ok(p_token) then
    raise exception 'lookup token rejected';
  end if;
  return public.home_lookup_visitor_hit(p_keys, p_day, p_limit);
end;
$$;

create or replace function public.home_lookup_cache_get_t(p_token text, p_address_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.home_lookup_token_ok(p_token) then
    raise exception 'lookup token rejected';
  end if;
  return (select payload from public.home_lookup_cache
          where address_key = p_address_key and expires_at > now());
end;
$$;

create or replace function public.home_lookup_cache_put_t(p_token text, p_address_key text, p_payload jsonb, p_fetched_at timestamptz, p_expires_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.home_lookup_token_ok(p_token) then
    raise exception 'lookup token rejected';
  end if;
  insert into public.home_lookup_cache (address_key, payload, fetched_at, expires_at)
  values (p_address_key, p_payload, p_fetched_at, p_expires_at)
  on conflict (address_key) do update
    set payload = excluded.payload, fetched_at = excluded.fetched_at, expires_at = excluded.expires_at;
end;
$$;

revoke all on function public.home_lookup_token_ok(text) from public, anon, authenticated;
revoke all on function public.home_lookup_reserve_t(text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.home_lookup_visitor_hit_t(text, text[], date, integer) from public, anon, authenticated;
revoke all on function public.home_lookup_cache_get_t(text, text) from public, anon, authenticated;
revoke all on function public.home_lookup_cache_put_t(text, text, jsonb, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.home_lookup_reserve_t(text, text, integer, integer) to anon, authenticated;
grant execute on function public.home_lookup_visitor_hit_t(text, text[], date, integer) to anon, authenticated;
grant execute on function public.home_lookup_cache_get_t(text, text) to anon, authenticated;
grant execute on function public.home_lookup_cache_put_t(text, text, jsonb, timestamptz, timestamptz) to anon, authenticated;
