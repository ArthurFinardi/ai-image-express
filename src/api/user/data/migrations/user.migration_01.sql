create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  roles text[] not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz
);

create unique index if not exists idx_users_email on users(lower(email));

create index if not exists idx_users_active on users(active);

create index if not exists idx_users_name on users(lower(name));
