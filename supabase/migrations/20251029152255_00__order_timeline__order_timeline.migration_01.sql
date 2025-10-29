create table if not exists order_timeline (
  id uuid primary key,
  order_id uuid not null,
  category text not null,
  event_type text not null,
  level text not null default 'info',
  message text not null,
  meta jsonb null,
  actor_id uuid null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_timeline_order_created on order_timeline(order_id, created_at desc);
create index if not exists idx_order_timeline_created on order_timeline(created_at desc);
create index if not exists idx_order_timeline_active on order_timeline(active);

