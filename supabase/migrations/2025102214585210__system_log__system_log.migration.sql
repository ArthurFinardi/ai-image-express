create table if not exists system_logs (
  id uuid primary key default gen_random_uuid(),
  level text not null,
  source text not null,
  message text not null,
  meta jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_system_logs_level on system_logs(level);
create index if not exists idx_system_logs_source on system_logs(lower(source));
create index if not exists idx_system_logs_created_at on system_logs(created_at desc);
create index if not exists idx_system_logs_active on system_logs(active);
