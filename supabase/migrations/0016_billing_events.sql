-- Payment-failure and refund state, recorded from Stripe webhooks and shown to admins.
alter table public.orders add column if not exists payment_failed_at timestamptz;
alter table public.orders add column if not exists refunded_pence integer not null default 0;

create table if not exists public.billing_events (
  id bigint generated always as identity primary key,
  order_id uuid references public.orders(id) on delete set null,
  kind text not null check (kind in ('payment_failed','refund')),
  amount_pence integer,
  stripe_ref text,
  detail text,
  created_at timestamptz not null default now()
);
create unique index if not exists billing_events_ref_idx on public.billing_events(kind, stripe_ref) where stripe_ref is not null;
alter table public.billing_events enable row level security;
-- No policies: service-role only.
