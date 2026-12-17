-- Launch funnel tables (Gates A and C). All service-role only: RLS is enabled
-- with no policies, so anon/authenticated clients cannot read or write them.

-- Waitlist for obligations we do not fulfil yet (never a buy button into zero steps).
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  sector text,
  fte_band text not null,
  module_name text,
  obligation text,
  created_at timestamptz not null default now()
);
create index if not exists waitlist_created_idx on public.waitlist(created_at desc);
alter table public.waitlist enable row level security;

-- "Email my plan" captures and the 90/30/7-day deadline reminder opt-in.
create table if not exists public.plan_emails (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  sector text,
  fte_band text,
  postcode_area text,
  headline text,
  reminders_opt_in boolean not null default false,
  consent_text text not null,
  consent_at timestamptz not null default now(),
  source text,
  partner text,
  unsub_token uuid not null default gen_random_uuid(),
  unsubscribed_at timestamptz,
  reminders_sent text[] not null default '{}',
  created_at timestamptz not null default now()
);
create unique index if not exists plan_emails_email_idx on public.plan_emails(lower(email));
create unique index if not exists plan_emails_unsub_idx on public.plan_emails(unsub_token);
alter table public.plan_emails enable row level security;

-- First-party, cookieless conversion events. Never stores email or identifiers.
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  name text not null,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_name_idx on public.analytics_events(name, created_at desc);
alter table public.analytics_events enable row level security;

-- Partner referral attribution (?partner=) on orders.
alter table public.orders add column if not exists partner text;
