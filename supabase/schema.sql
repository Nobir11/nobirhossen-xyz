-- nobirhossen.xyz member system schema
-- Run once in Supabase SQL Editor. Server APIs use the service-role key only;
-- RLS is enabled with NO public policies, so anon/authenticated keys can read nothing.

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

-- Intentionally no policies: only the server-side service-role key
-- (SUPABASE_SERVICE_ROLE_KEY in Vercel env, never in the browser) can access data.
