-- chat conversations and messages (phase 1)
create table if not exists chat_conversations (
  id uuid primary key default gen_random_uuid(),
  channel text not null default 'web',
  status text not null default 'open' check (status in ('open','pending','closed')),
  created_by_user_id uuid,
  assigned_agent_id uuid,
  anon_chat_id text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chat_conversations_status_updated
  on chat_conversations(status, coalesce(last_message_at, created_at) desc);

create table if not exists chat_conversation_participants (
  conversation_id uuid not null references chat_conversations(id) on delete cascade,
  user_id uuid,
  kind text not null check (kind in ('end_user','agent')),
  anon_chat_id text,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, coalesce(user_id, gen_random_uuid()))
);

-- messages da conversa
create table if not exists chat_conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat_conversations(id) on delete cascade,
  sender_id uuid,
  sender_role text not null check (sender_role in ('user','agent','system')),
  content text,
  content_type text not null default 'text',
  reply_to_message_id uuid references chat_conversation_messages(id),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);

create index if not exists idx_chat_conv_messages_conv_created
  on chat_conversation_messages(conversation_id, created_at);

-- recibos de leitura/entrega
create table if not exists chat_message_receipts (
  message_id uuid not null references chat_conversation_messages(id) on delete cascade,
  user_id uuid not null,
  status text not null check (status in ('delivered','read')),
  at timestamptz not null default now(),
  primary key (message_id, user_id, status)
);

-- anexos
create table if not exists chat_message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references chat_conversation_messages(id) on delete cascade,
  storage_path text not null,
  mime text not null,
  size_bytes bigint,
  width int,
  height int,
  created_at timestamptz not null default now()
);

