create table if not exists agents (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  prompt text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_agents_active on agents(active);

create index if not exists idx_agents_name on agents(lower(name));
