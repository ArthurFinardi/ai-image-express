create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  external_ref text not null,
  name text not null,
  email text not null,
  phone text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_customers_external_ref on customers(lower(external_ref));

create index if not exists idx_customers_active on customers(active);

create index if not exists idx_customers_name on customers(lower(name));
