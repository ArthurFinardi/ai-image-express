create table if not exists customer_summary (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null,
  name text not null,
  email text not null,
  total_orders integer not null default 0,
  last_order_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_customer_summary_customer on customer_summary(customer_id);

create index if not exists idx_customer_summary_active on customer_summary(active);

create index if not exists idx_customer_summary_name on customer_summary(lower(name));
