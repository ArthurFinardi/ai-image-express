create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null,
  order_id uuid not null,
  role text not null,
  content text not null,
  audio_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_active on chat_messages(active);

create index if not exists idx_chat_messages_content on chat_messages(lower(content));
