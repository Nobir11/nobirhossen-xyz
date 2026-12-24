-- nobirhossen.xyz member system schema
-- Run once in Supabase SQL Editor. Server APIs use the PUBLIC publishable key
-- plus a shared DB_GATEWAY_SECRET sent as the x-gateway-secret header.
-- RLS policies below allow access ONLY when that header matches the secret
-- substituted for __DB_GATEWAY_SECRET__ at run time (never commit the real
-- secret). Without the header, anon/authenticated can read/write nothing.
-- No service_role key is needed in Vercel.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id text primary key,                       -- Google sub (or 'manual:<email>' for admin-added)
  email text not null unique,
  name text not null default '',
  picture_url text not null default '',
  phone text not null default '',
  profession text not null default '',
  about text not null default '',
  company text not null default '',
  website text not null default '',
  socials jsonb not null default '{}'::jsonb,
  city text not null default '',
  country text not null default '',
  skills text not null default '',
  interests text not null default '',
  goals text not null default '',
  status text not null default 'active' check (status in ('active','removed')),
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists public.access_grants (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  resource_slug text not null,
  granted_by text not null default '',
  created_at timestamptz not null default now(),
  unique (email, resource_slug)
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  resource_slug text not null default '',
  message text not null default '',
  status text not null default 'queued' check (status in ('queued','sent','failed')),
  created_by text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  target text not null default '',
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists profiles_email_idx on public.profiles (lower(email));
create index if not exists profiles_status_idx on public.profiles (status);
create index if not exists access_grants_email_idx on public.access_grants (lower(email));
create index if not exists invites_email_idx on public.invites (lower(email));

alter table public.profiles enable row level security;
alter table public.access_grants enable row level security;
alter table public.invites enable row level security;
alter table public.admin_audit enable row level security;

-- Gateway policies: full access only when the request carries the shared
-- secret header. Replace __DB_GATEWAY_SECRET__ with the real secret (same
-- value as DB_GATEWAY_SECRET in Vercel env) when running this in the SQL
-- Editor. The real secret must never be committed to the repo.
grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.access_grants to anon, authenticated;
grant select, insert, update, delete on public.invites to anon, authenticated;
grant select, insert, update, delete on public.admin_audit to anon, authenticated;

drop policy if exists gateway_all on public.profiles;
create policy gateway_all on public.profiles
  for all to anon, authenticated
  using (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__')
  with check (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__');

drop policy if exists gateway_all on public.access_grants;
create policy gateway_all on public.access_grants
  for all to anon, authenticated
  using (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__')
  with check (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__');

drop policy if exists gateway_all on public.invites;
create policy gateway_all on public.invites
  for all to anon, authenticated
  using (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__')
  with check (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__');

drop policy if exists gateway_all on public.admin_audit;
create policy gateway_all on public.admin_audit
  for all to anon, authenticated
  using (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__')
  with check (coalesce(current_setting('request.headers', true)::json->>'x-gateway-secret', '') = '__DB_GATEWAY_SECRET__');
