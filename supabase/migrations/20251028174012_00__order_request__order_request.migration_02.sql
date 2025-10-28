-- Adiciona colunas para esteira de fulfillment do pedido
alter table if exists order_requests
  add column if not exists fulfillment_status text,
  add column if not exists assigned_agent_id uuid,
  add column if not exists due_at timestamptz,
  add column if not exists progress integer;

create index if not exists idx_order_requests_fulfillment on order_requests(fulfillment_status);
create index if not exists idx_order_requests_assigned on order_requests(assigned_agent_id);

