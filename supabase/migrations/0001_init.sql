-- TokenTrim (by Meterline) Database Schema
-- Stores anonymized public audit reports alongside private lead capture fields,
-- plus atomic Postgres-backed rate limits and a hard $5/day LLM spend guard.

create extension if not exists pgcrypto;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  workload_json jsonb not null,
  summary_json jsonb not null,
  lead_email text not null,
  company_name text,
  role text,
  spend_band text,
  alert_only boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_slug on public.reports (slug);
create index if not exists idx_reports_created_at on public.reports (created_at desc);

alter table public.reports enable row level security;

-- Lock down direct anon access; all reads/writes go through server-side service role
-- using explicit column projections (never exposing lead_email or company_name publicly).
revoke all on table public.reports from anon, authenticated;

create table if not exists public.rate_limits (
  bucket_key text primary key,
  hit_count integer not null default 0,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from anon, authenticated;

create or replace function public.increment_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
as $$
declare
  v_now timestamptz := now();
  v_new_reset timestamptz := v_now + make_interval(secs => p_window_seconds);
  v_count integer;
  v_reset timestamptz;
begin
  insert into public.rate_limits (bucket_key, hit_count, reset_at)
  values (p_bucket_key, 1, v_new_reset)
  on conflict (bucket_key) do update
    set hit_count = case
      when public.rate_limits.reset_at <= v_now then 1
      else public.rate_limits.hit_count + 1
    end,
    reset_at = case
      when public.rate_limits.reset_at <= v_now then v_new_reset
      else public.rate_limits.reset_at
    end
  returning hit_count, public.rate_limits.reset_at into v_count, v_reset;

  allowed := v_count <= p_limit;
  remaining := greatest(0, p_limit - v_count);
  reset_at := v_reset;
  return next;
end;
$$;

create table if not exists public.daily_spend_guard (
  day_key date primary key,
  spend_usd numeric(12, 6) not null default 0,
  request_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.daily_spend_guard enable row level security;
revoke all on table public.daily_spend_guard from anon, authenticated;

create or replace function public.reserve_daily_llm_spend(
  p_day date,
  p_estimated_usd numeric,
  p_hard_cap_usd numeric
)
returns table (
  allowed boolean,
  current_spend_usd numeric
)
language plpgsql
security definer
as $$
declare
  v_spend numeric(12, 6);
begin
  insert into public.daily_spend_guard (day_key, spend_usd, request_count, updated_at)
  values (p_day, 0, 0, now())
  on conflict (day_key) do nothing;

  select spend_usd into v_spend
  from public.daily_spend_guard
  where day_key = p_day
  for update;

  if (v_spend + p_estimated_usd) > p_hard_cap_usd then
    allowed := false;
    current_spend_usd := v_spend;
    return next;
    return;
  end if;

  update public.daily_spend_guard
  set spend_usd = v_spend + p_estimated_usd,
      request_count = request_count + 1,
      updated_at = now()
  where day_key = p_day
  returning spend_usd into v_spend;

  allowed := true;
  current_spend_usd := v_spend;
  return next;
end;
$$;

create or replace function public.reconcile_daily_llm_spend(
  p_day date,
  p_delta_usd numeric
)
returns void
language plpgsql
security definer
as $$
begin
  update public.daily_spend_guard
  set spend_usd = greatest(0, spend_usd + p_delta_usd),
      updated_at = now()
  where day_key = p_day;
end;
$$;
