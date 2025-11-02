# Plano do SaaS — Edição de Imagens com IA

Este documento descreve a visão, escopo de versões (V1/V2), arquitetura,
modelagem sugerida, fluxos principais, segurança, métricas e um backlog
priorizado para o SaaS de edição de imagens com IA.

## 1) Visão e Objetivos

- Produto: plataforma SaaS para edição de imagens com IA.
- Canais:
  - Chat do cliente: capta demanda, recebe fotos, cria/acompanha pedidos e
    recebe as entregas (download/preview).
  - Backoffice: módulos “Pedidos” (esteira e status) e “Atendimentos” (execução
    por especialistas humanos na V1; agentes de IA na V2).
- Objetivo V1: fluxo ponta‑a‑ponta manual e rastreável (upload → produção →
  entrega → aprovação → pagamento → fechamento).
- Objetivo V2: automação por agentes (orquestração, escalonamento, auditoria e
  tarifação dinâmica por uso/complexidade).

## 2) Escopo por Versão

### V1 — Execução Manual (MVP)

- Chat com anexos: upload de imagens, preview, download (signed URLs).
- Pedidos (orders) com 1+ itens (services) e pipeline de status.
- Atendimentos (fila, atribuição de operador, upload de saídas processadas,
  pedir revisão, concluir item).
- Financeiro básico: emissão/registro de faturas, gate de entrega final por
  pagamento quando aplicável.
- Segurança: RLS + policies por tabela sensível; CORS; cookies SSR ajustados em
  dev; logs com request‑id.

### V2 — Agentes de IA

- Pipelines assíncronos por item (fila/worker): consumir insumos, processar,
  anexar saída, atualizar status e notificar chat.
- Orquestração por tipo de serviço (prompt/workflow versionado), com auditoria e
  fallback humano.
- Tarifação dinâmica por complexidade/uso.

## 3) Arquitetura (mapeada ao repositório)

- Backend: Deno + Hono (APIs por módulo) empacotadas como Supabase Edge
  Functions; documentação OpenAPI/Swagger/Scalar.
- Web: Fresh (SSR + islands), rotas finas que delegam a features (chat, login,
  home, admin).
- Infra: Supabase (DB/Auth/Storage/Functions), migrations agregadas via
  `deploy.script` e `.githooks/pre-commit`.
- Núcleo reutilizável: helpers, logger, http client e factories Supabase em
  `src/core`.

## 4) Modelagem Sugerida

Observação: a base já possui `order_requests`, `order_timeline`, estruturas de
chat (`chat_conversations`, `chat_conversation_messages`,
`chat_message_attachments`).

- `orders` (se ainda não existir): id, customer_id, status, total_cents,
  created_at, updated_at.
- `order_items`: id, order_id, product_id, status, price_cents, notes,
  created_at, updated_at.
- `order_item_assets` (ou estender `chat_message_attachments`): id,
  order_item_id, kind ('source'|'processed'), storage_path, mime, size_bytes,
  width, height, created_at.
- `invoices`: id, order_id, amount_cents, status ('UNPAID'|'PAID'|'REFUNDED'),
  provider_ref, invoice_url, paid_at, created_at.
- `order_timeline` (existente): registrar eventos relevantes (criação, upload,
  entrega, transições de status, pagamento, aprovação/retrabalho).

Estados recomendados

- Pedido: DRAFT → OPEN → IN_PROGRESS → WAITING_REVIEW → APPROVED|REWORK →
  DELIVERED → CLOSED|CANCELED.
- Item: DRAFT → IN_PROGRESS → WAITING_REVIEW → APPROVED|REWORK → DONE.

## 5) Segurança (RLS/Policies) — Diretrizes

- Habilitar RLS e criar policies para:
  - orders / order_items: leitura do dono (cliente autenticado) e operadores;
    escrita por operadores e service role; cliente pode criar e ver seus
    próprios.
  - order_item_assets: leitura pelo dono do `order_id` e operadores; escrita
    pelo backoffice/service role; acesso a arquivos via signed URL.
  - chat_conversation_*: visível a participantes e operadores.
  - invoices: leitura por dono do pedido e operadores; escrita por operadores.
- CORS: permitir origens do web/app; expor cabeçalhos necessários (auth, range,
  content‑type); métodos GET/POST/PUT/DELETE/PATCH.
- Cookies SSR: `Secure` condicional em localhost; SameSite Lax; HttpOnly para
  tokens sensíveis.

## 6) Fluxos Principais (V1)

1. Cliente inicia chat → descreve serviço → envia fotos (anexos) → cria `order`
   - `order_items` (ou `order_request` → `order`) → timeline registra evento.
2. Backoffice visualiza fila (Atendimentos) → atribui operador → baixa insumos →
   processa manualmente → sobe saídas como `processed` → timeline + mensagem ao
   cliente com links (signed URLs).
3. Cliente baixa arquivos → marca como `APPROVED` ou solicita `REWORK` →
   timeline registra ação; itens/pedido avançam de estado.
4. Financeiro: emitir/registrar fatura; travar entrega final (quando exigido)
   até `PAID`.

## 7) Integrações e Armazenamento de Arquivos

- Bucket `images` no Supabase Storage.
- Upload: feito pelo backend (service role) ou upload direto com token escopo
  controlado; registrar metadados em
  `order_item_assets`/`chat_message_attachments`.
- Download: apenas via signed URLs com expiração curta; opcionalmente marca
  d’água em previews antes de pagamento.

## 8) Métricas e KPIs

- Conversão: conversas → pedidos, pedidos → pagos.
- Latência de atendimento: tempo entre abertura e primeira resposta; tempo até
  primeira entrega; tempo de ciclo até aprovação.
- Qualidade: % retrabalho; NPS por pedido.
- Custos/Receita: ticket médio; margem por serviço (em V2 por uso de IA).

## 9) Riscos e Mitigações

- Vazamento de arquivos: usar signed URLs curtas, RLS estrita e logs de acesso.
- Uploads grandes: limites e validação de MIME/size; processamento assíncrono.
- Dependência de terceiros (pagamentos): feature flag e fallback manual.
- Escala: isolar pipelines por item; usar filas na V2 para IA.

## 10) Backlog Priorizado (V1)

1. Storage + policies + migrations (`order_item_assets` e vínculo com chat).
2. Chat com anexos (UI + endpoints; signed URLs; preview/download).
3. Backoffice “Atendimentos” (fila, atribuição, upload de saídas, ações de
   status, filtro por prioridade).
4. Esteira de `orders`/`order_items` (transições e integração com
   `order_timeline`).
5. Financeiro (MVP): `invoices`, emissão/registro manual e gates de entrega.
6. Segurança/Observabilidade: CORS, cookies em dev, request‑id nos logs.
7. Testes: domínio (entities/services), mapeadores e principais handlers.

## 11) Próximos Passos

- Definir provedor de pagamento (Stripe/Mercado Pago/Pagar.me) e fatura por
  pedido ou por item.
- Especificar limites/formatos de upload e políticas de retenção.
- Decidir sobre entrega parcial (liberar itens individualmente) e sobre previews
  com marca d’água.
- Implementar migrations do V1 e endpoints de upload/download; ajustar UI do
  chat e do backoffice.

---

Este plano está alinhado à arquitetura do repositório (APIs modulares, Fresh,
Supabase) e cobre o essencial para um MVP funcional e seguro, preparando o
terreno para automações por agentes de IA na V2.
