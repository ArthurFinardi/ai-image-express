create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  product_id uuid not null,
  title text not null,
  quantity integer not null,
  unit_price_cents integer not null,
  total_price_cents integer not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_order_items_order on order_items(order_id);

create index if not exists idx_order_items_active on order_items(active);

create index if not exists idx_order_items_title on order_items(lower(title));
