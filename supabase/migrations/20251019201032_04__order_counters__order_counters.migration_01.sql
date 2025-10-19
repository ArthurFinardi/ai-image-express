create table if not exists order_counters (
  id uuid primary key default gen_random_uuid(),
  status text not null,
  total_orders integer not null default 0,
  total_amount_cents integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_order_counters_status on order_counters(status);

create index if not exists idx_order_counters_active on order_counters(active);
