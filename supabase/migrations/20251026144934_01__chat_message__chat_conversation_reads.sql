-- Read receipts per conversation per user (agent)
create table if not exists public.chat_conversation_reads (
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  user_id uuid not null,
  last_seen_at timestamptz not null default now(),
  constraint chat_conversation_reads_pkey primary key (conversation_id, user_id)
);

create index if not exists idx_chat_reads_user on public.chat_conversation_reads(user_id);
create index if not exists idx_chat_reads_seen_at on public.chat_conversation_reads(last_seen_at desc);

