create table if not exists product_summary (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null,
  title text not null,
  active boolean not null default true,
  total_orders integer not null default 0,
  revenue_cents integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_product_summary_product on product_summary(product_id);

create index if not exists idx_product_summary_active on product_summary(active);

create index if not exists idx_product_summary_title on product_summary(lower(title));
