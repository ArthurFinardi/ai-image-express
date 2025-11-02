# Plano do Produto — Image Express (SaaS de Edição de Imagens com IA)

Este documento consolida o entendimento do produto, o escopo da V1 (MVP),
modelagem sugerida, fluxos principais, perguntas abertas e próximos passos.

## 1) Visão Geral

- Produto: SaaS de edição de imagens com IA.
- Canais:
  - Chat do cliente: capta demanda, recebe fotos, cria/acompanha pedidos e
    entrega arquivos processados (download).
  - Backoffice: módulos “Pedidos” (esteira e status) e “Atendimentos” (interação
    humana, produção/entrega) para especialistas.
- Fases:
  - V1: execução manual por especialistas via backoffice.
  - V2: automação do fluxo por agentes de IA.
- Pedido: contém 1+ serviços (itens). Cada item recebe arquivos de entrada
  (fotos) e de saída (processados) e evolui em um pipeline de status.

## 2) O que já existe (alinhamento com o repositório)

- Módulos/domínios base: `products`, `customers`, `order_item`, `order_request`,
  `order_timeline`, `chat_message`, `user`, com APIs Hono e OpenAPI.
- Chat SSR/Web (Fresh) com estrutura de features e rotas públicas (login/chat).
- Integração Supabase (DB/Auth/Functions), migrations agregadas e CI/CD por
  módulo.
- Anexos no chat já previstos em migrations (`chat_message_attachments`) que
  podemos reutilizar/estender para o caso de uploads do cliente e entregas.

## 3) Escopo V1 (MVP)

- Upload e entrega de arquivos
  - Bucket `images` no Supabase Storage com policies (leitura para o dono;
    escrita via service role/backoffice; expiradas por URL assinada).
  - API/rotas para upload no chat (anexos) e anexar saídas processadas pelo
    backoffice.
  - Signed URLs para download no chat do cliente.
  - Tabela de vinculação dos assets com itens do pedido (ver Modelagem).

- Chat com anexos
  - Enviar/visualizar anexos (cliente e backoffice), preview e “baixar”.
  - Mensagens referenciam assets (linkagem consistente a itens/pedidos quando
    aplicável).

- Pedidos (esteira)
  - Estados mínimos: `DRAFT → OPEN → IN_PROGRESS → WAITING_REVIEW → APPROVED |`
    `REWORK → DELIVERED → CLOSED | CANCELED`.
  - Atualização automática da timeline ao anexar saídas, concluir itens e
    transicionar estados.

- Atendimentos (backoffice)
  - Fila/lista por conversa/pedido, upload das saídas, marcar item como
    concluído, solicitar revisão, reabrir.
  - Atribuição Operador ↔ atendimento; filtros por status/prioridade.

- Financeiro (MVP)
  - Fatura/charge por pedido (ou por item), estados: `UNPAID/PAID/REFUNDED`;
    registro de pagamento manual.
  - Regra de entrega final condicionada a `PAID` (quando aplicável).

- Segurança/Acabamento
  - RLS + policies para `orders`, `order_items`, `assets`, `chat_*`.
  - CORS nas APIs Hono quando consumidas pelo web/app.
  - Cookies no SSR com `Secure` condicional em dev; logs com `request-id`.

## 4) Modelagem Sugerida (tabelas/entidades)

Observação: já existem `order_timeline`, `order_requests`, `chat_conversation_*`
(e `chat_message_attachments`). Abaixo, extensões para fechar V1.

- `orders` (se não existir ainda)
  - `id (uuid)`, `customer_id (uuid)`, `status (text)`, `total_cents (int)`,
    `created_at`, `updated_at`.
- `order_items`
  - `id`, `order_id`, `product_id`, `status`, `price_cents`, `notes`,
    `created_at`, `updated_at`.
- `order_item_assets` (ou `assets` com FK opcional para `order_item_id`)
  - `id`, `order_item_id`, `kind ('source'|'processed')`, `storage_path`,
    `mime`, `size_bytes`, `width`, `height`, `created_at`.
  - Alternativa: estender `chat_message_attachments` com FK `order_item_id` para
    relacionar uploads/entregas ao item correspondente.
- `invoices` (financeiro MVP)
  - `id`, `order_id`, `amount_cents`, `status ('UNPAID'|'PAID'|'REFUNDED')`,
    `provider_ref` (opcional), `invoice_url` (opcional), `paid_at`,
    `created_at`.
- `order_timeline` (já existe)
  - Usar para auditar eventos: criação, upload, entrega, transições de status,
    aprovação/retrabalho, pagamento.

RLS/Policies (diretrizes)

- Leitura/escrita de `orders`/`order_items`: dono (cliente autenticado) ou
  operadores/`service_role`.
- `order_item_assets`: leitura por dono do `order_id`, escrita por backoffice.
- `chat_conversation_*`: somente participantes e operadores.
- `invoices`: leitura por dono do pedido e operadores; escrita por operadores.

## 5) Fluxos Principais

1. Cliente inicia chat → descreve serviço → envia fotos (anexos) → cria `order`
   - `order_items` (ou `order_request` → `order`).
2. Backoffice (Atendimentos) recebe fila → atribui operador → baixa insumos →
   produz manualmente → sobe saídas como `processed`.
3. Chat notifica entrega (mensagem com anexos processados) → cliente baixa
   arquivos → marca como `APPROVED` ou solicita `REWORK`.
4. Ao aprovar todos os itens, pedido muda para `DELIVERED`/`CLOSED`.
5. Financeiro: emitir/registrar fatura; condicionar entrega final a pagamento,
   conforme regra do negócio.

## 6) V2 — Agentes de IA

- Pipelines assíncronos por item (fila/worker): consumir input, processar,
  anexar saída, atualizar status e disparar avisos no chat.
- Orquestração por tipo de serviço (prompt/workflow versionado), com auditoria e
  fallback humano.
- Tarifação dinâmica por complexidade/uso.

## 7) Perguntas Abertas

- Provedor de pagamento preferido (Stripe, Mercado Pago, Pagar.me)? Fatura por
  pedido ou por item?
- Limites de upload: tamanho/formatos, retenção, versionamento e expiração.
- Entrega parcial: liberar itens antes do pedido completo?
- Pré-visualização com marca d’água antes do pagamento faz sentido?

## 8) Próximos Passos (sequenciamento)

1. Storage + RLS + migrations de `order_item_assets`/vínculo com
   `chat_message_attachments`.
2. Chat com anexos (upload/download assinado; UI de preview/baixar).
3. Backoffice “Atendimentos”: fila/atribuição, upload de saídas, ações de
   status.
4. Esteira de `orders`/`order_items`: transições e atualização automática da
   `order_timeline`.
5. Financeiro (MVP): `invoices`, emissão/registro manual e travas de entrega.
6. Segurança/Observabilidade: CORS, cookies em dev, logs com `request-id`.
7. Testes: domínio (entities/services), mapeadores e APIs críticas.

---

Este plano se baseia nas estruturas já presentes (APIs modulares, chat,
Supabase) e foca em completar o fluxo ponta‑a‑ponta de upload → produção →
entrega → pagamento, garantindo segurança (RLS) e auditabilidade.
