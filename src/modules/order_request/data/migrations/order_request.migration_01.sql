create table if not exists order_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null,
  product_id uuid not null,
  status text not null,
  amount_cents integer not null,
  asaas_charge_id text,
  asaas_invoice_url text,
  items jsonb not null default '[]'::jsonb,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_order_requests_customer on order_requests(customer_id);

create index if not exists idx_order_requests_status on order_requests(status);

create index if not exists idx_order_requests_active on order_requests(active);
