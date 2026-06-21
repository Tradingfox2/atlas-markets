-- Atlas Markets — initial schema (applied to project qzqjgjcnnrqlhlztvvxz)
-- Security model: tier lives in profiles and is NEVER user-writable (only the
-- service role / Stripe webhook may change it), so per-tier limits are trustworthy.

-- ── profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  tier smallint not null default 1 check (tier in (1, 2, 3)),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Users may read ONLY their own profile. No insert/update policy → users cannot
-- change their own tier; the service role bypasses RLS for legitimate upgrades.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);

-- Auto-create a profile (tier 1 / Free) on signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, tier)
  values (new.id, new.email, 1)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── watchlists (row-level ownership) ─────────────────────────────────────────
create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ticker text not null,
  created_at timestamptz not null default now(),
  unique (user_id, ticker)
);
alter table public.watchlists enable row level security;

drop policy if exists watchlists_select_own on public.watchlists;
create policy watchlists_select_own on public.watchlists
  for select using (auth.uid() = user_id);

drop policy if exists watchlists_insert_own on public.watchlists;
create policy watchlists_insert_own on public.watchlists
  for insert with check (auth.uid() = user_id);

drop policy if exists watchlists_delete_own on public.watchlists;
create policy watchlists_delete_own on public.watchlists
  for delete using (auth.uid() = user_id);

-- ── pillar_scores (daily time series — the data moat) ────────────────────────
create table if not exists public.pillar_scores (
  id bigint generated always as identity primary key,
  ticker text not null,
  as_of date not null default current_date,
  profitability smallint,
  growth smallint,
  financial_health smallint,
  cash_generation smallint,
  valuation smallint,
  composite smallint,
  created_at timestamptz not null default now(),
  unique (ticker, as_of)
);
alter table public.pillar_scores enable row level security;

-- Scores are non-personal reference data: any user may read.
-- Writes happen via the service role (server) only → no user write policy.
drop policy if exists pillar_scores_read_all on public.pillar_scores;
create policy pillar_scores_read_all on public.pillar_scores
  for select using (true);

create index if not exists pillar_scores_ticker_idx on public.pillar_scores (ticker, as_of desc);
