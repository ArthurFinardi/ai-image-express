-- add columns to support title/pinned/archived/active
alter table if exists chat_conversations
  add column if not exists title text,
  add column if not exists pinned boolean not null default false,
  add column if not exists archived boolean not null default false,
  add column if not exists active boolean not null default true;

create index if not exists idx_chat_conversations_active on chat_conversations(active);
create index if not exists idx_chat_conversations_archived on chat_conversations(archived);
create index if not exists idx_chat_conversations_pinned on chat_conversations(pinned desc);
