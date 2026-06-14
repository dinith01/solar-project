-- Solar Power Grid Monitoring — Database Schema
-- Run this in the Supabase SQL editor (or `supabase db push` if using the CLI).

-- ============================================================
-- Extensions
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- Enums
-- ============================================================
do $$ begin
  create type node_type as enum ('generation', 'house');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type relay_state as enum ('connected', 'cutoff');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type user_role as enum ('viewer', 'admin');
exception
  when duplicate_object then null;
end $$;

-- ============================================================
-- nodes — one row per physical endpoint (generation + 3 houses)
-- ============================================================
create table if not exists public.nodes (
  id text primary key,              -- e.g. 'gen-01', 'house-01', 'house-02', 'house-03'
  name text not null,               -- display name e.g. "Solar Generation", "House 1"
  type node_type not null,
  has_relay boolean not null default true,
  device_token text not null,       -- shared secret used by the ESP32 for this node
  created_at timestamptz not null default now()
);

-- ============================================================
-- readings — time-series sensor data (system of record)
-- ============================================================
create table if not exists public.readings (
  id bigint generated always as identity primary key,
  node_id text not null references public.nodes(id) on delete cascade,
  voltage numeric(6,2) not null,
  current numeric(6,2) not null,
  power numeric(8,2) not null,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_readings_node_time
  on public.readings (node_id, recorded_at desc);

-- ============================================================
-- relay_commands — desired relay state, set by admins
-- ============================================================
create table if not exists public.relay_commands (
  node_id text primary key references public.nodes(id) on delete cascade,
  desired_state relay_state not null default 'connected',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

-- ============================================================
-- relay_status — actual relay state, reported by the ESP32
-- ============================================================
create table if not exists public.relay_status (
  node_id text primary key references public.nodes(id) on delete cascade,
  actual_state relay_state not null default 'connected',
  last_reported_at timestamptz
);

-- ============================================================
-- profiles — maps auth.users to an application role
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role user_role not null default 'viewer',
  created_at timestamptz not null default now()
);

-- Auto-create a profile (default role: viewer) whenever a new user signs up.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'viewer')
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.nodes enable row level security;
alter table public.readings enable row level security;
alter table public.relay_commands enable row level security;
alter table public.relay_status enable row level security;
alter table public.profiles enable row level security;

-- nodes: any authenticated user can read
drop policy if exists "nodes_select_authenticated" on public.nodes;
create policy "nodes_select_authenticated" on public.nodes
  for select using (auth.role() = 'authenticated');

-- readings: any authenticated user can read.
-- No insert/update/delete policy — only the service-role client (used by
-- the /api/ingest route) can write, since it bypasses RLS entirely.
drop policy if exists "readings_select_authenticated" on public.readings;
create policy "readings_select_authenticated" on public.readings
  for select using (auth.role() = 'authenticated');

-- relay_commands: any authenticated user can read; only admins can update.
drop policy if exists "relay_commands_select_authenticated" on public.relay_commands;
create policy "relay_commands_select_authenticated" on public.relay_commands
  for select using (auth.role() = 'authenticated');

drop policy if exists "relay_commands_update_admin" on public.relay_commands;
create policy "relay_commands_update_admin" on public.relay_commands
  for update using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- relay_status: any authenticated user can read.
-- Writes only via the service-role client (ESP32-facing PATCH endpoint).
drop policy if exists "relay_status_select_authenticated" on public.relay_status;
create policy "relay_status_select_authenticated" on public.relay_status
  for select using (auth.role() = 'authenticated');

-- profiles: a user can read their own profile.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

-- ============================================================
-- Realtime publication
-- ============================================================
do $$ begin
  alter publication supabase_realtime add table public.readings;
exception
  when duplicate_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.relay_status;
exception
  when duplicate_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.relay_commands;
exception
  when duplicate_object then null;
end $$;
