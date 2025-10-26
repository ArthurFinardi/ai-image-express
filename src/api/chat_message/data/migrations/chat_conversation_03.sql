-- Optional tags support on conversations
alter table if exists public.chat_conversations
  add column if not exists tags text[] default '{}'::text[];

create index if not exists idx_chat_conversations_tags on public.chat_conversations using gin (tags);

