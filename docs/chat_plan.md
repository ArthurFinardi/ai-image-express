# Plano de Desenvolvimento — Chat (Conversas, Mensagens, Agentes)

Este documento descreve a evolução do módulo `chat_message` para um sistema de
chat completo, alinhado à arquitetura já estabelecida (domínio → data →
presenter/API), e as integrações mínimas com o módulo `user`.

Objetivo: permitir conversas entre usuários e atendentes (humanos e IA), com
histórico, anexos e reconhecimento de usuários autenticados e não autenticados
(anônimos via `chatId`).

---

## 1) Estado atual (resumo)

- Módulo `chat_message` (src/api/chat_message):
  - Entidade atual: `ChatMessage` com campos ligados a `customerId`, `orderId`,
    `role`, `content`, etc. CRUD exposto via `chat_message.api.ts`.
  - Camadas implementadas: `domain/` (entities/services), `data/` (datasource,
    repositories, model), `presenter/` (viewmodel + Hono API).
- Módulo `user` (src/api/user):
  - Entidade `User` com `name`, `email`, `roles[]`, `active`, timestamps.
  - Não diferencia explicitamente usuários “bot” ou “anônimos”.

Limitação: `chat_message` atual não modela conversas/participantes; é um CRUD
pontual de mensagem. Para suportar múltiplos atendentes/usuários, estados de
conversa, anexos e leitura, vamos introduzir entidades complementares dentro do
próprio módulo `chat_message`.

---

## 2) Modelo de dados proposto (novo)

Novas tabelas (no módulo `chat_message`):

- `conversations`
  - `id uuid pk`
  - `channel text` default 'web'
  - `status` enum('open','pending','closed') default 'open'
  - `created_by_user_id uuid nullable` (se autenticado)
  - `assigned_agent_id uuid nullable`
  - `anon_chat_id text nullable` (identifica visitante não autenticado)
  - `last_message_at timestamptz`
  - `created_at timestamptz`, `updated_at timestamptz`

- `conversation_participants`
  - `conversation_id uuid fk -> conversations`
  - `user_id uuid nullable fk -> users`
  - `kind` enum('end_user','agent')
  - `anon_chat_id text nullable` (quando não há `user_id`)
  - `joined_at timestamptz`
  - PK (`conversation_id`, `user_id`, `anon_chat_id`)

- `messages`
  - `id uuid pk`
  - `conversation_id uuid fk`
  - `sender_id uuid nullable fk -> users`
  - `sender_role` enum('user','agent','system')
  - `content text`
  - `content_type text` default 'text' (ex.: 'markdown','json')
  - `reply_to_message_id uuid nullable fk -> messages`
  - `metadata jsonb` default '{}'
  - `created_at timestamptz`, `edited_at timestamptz nullable`,
    `deleted_at timestamptz nullable`

- `message_receipts`
  - `message_id uuid fk -> messages`
  - `user_id uuid fk -> users`
  - `status` enum('delivered','read')
  - `at timestamptz`
  - PK (`message_id`,`user_id`,`status`)

- `attachments`
  - `id uuid pk`
  - `message_id uuid fk -> messages`
  - `storage_path text`
  - `mime text`
  - `size_bytes bigint`, `width int nullable`, `height int nullable`
  - `created_at timestamptz`

Observações:

- `anon_chat_id` permite reconhecer usuários não autenticados (gerado no web e
  enviado ao backend). Quando autenticado, usamos `user_id`.
- `assigned_agent_id` pode ser um agente humano ou um “agente de IA” (um usuário
  com flag `is_bot = true`, ver seção 3.1).

Compatibilidade:

- Manteremos a tabela existente `chat_messages` enquanto migramos; os serviços
  novos passam a usar as novas tabelas. Opcionalmente criaremos um script de
  migração para regravar histórico quando aplicável.

---

## 3) Ajustes mínimos no módulo `user` (se necessário)

- Adicionar flags opcionais:
  - `is_bot boolean not null default false` (para distinguir agente de IA)
  - `is_anonymous boolean not null default false` (para visitantes
    materializados como usuário, caso optemos por criá‑los)
- Alternativa: não criar usuários para visitantes; usar somente `anon_chat_id`.
  (Preferível para reduzir entropia, mantendo `user` limpo.)

Migrations no `user` só serão criadas se decidirmos materializar bots/visitantes
na tabela `users`. Inicialmente, podemos operar sem mudanças em `user`.

---

## 4) Camadas e contratos (respeitando a arquitetura)

Estrutura em `src/api/chat_message/`:

- `domain/`
  - `entities/`
    - `conversation.entity.ts`
    - `message.entity.ts`
    - `attachment.entity.ts`
    - `participant.entity.ts`
  - `repositories/`
    - `IConversation.repository.ts`
    - `IMessage.repository.ts`
    - `IAttachment.repository.ts`
  - `services/`
    - `conversation.service.ts` (orquestrador principal)
    - `message.service.ts`
    - `attachment.service.ts`

- `data/`
  - `model/` (mapeia record <-> entidade, valida)
  - `datasource/` (Supabase client, SQL, paginação)
  - `repositories/` (adapta `datasource` p/ contratos do domínio)
  - `migrations/` (SQL das novas tabelas)

- `presenter/`
  - `conversation.viewmodel.ts`, `message.viewmodel.ts`
  - `conversation.api.ts`, `message.api.ts` (Hono)
  - `index.ts` (fábrica repo → service → viewmodel → api), mantendo o padrão já
    usado hoje.

Observações:

- O `conversation.service` decide abertura/busca de conversa por `user_id` ou
  `anon_chat_id`, insere participante se necessário e delega envio de mensagens
  ao `message.service`.
- Nenhuma importação de presenter → data; dependência é domínio → data e
  presenter → domínio, seguindo o padrão atual.

---

## 5) Endpoints (HTTP — Hono)

Base: `/chat_message`

- Conversas
  - `POST /conversations`
    - body: `{ subject?, channel?, userId?, anonChatId?, initialMessage? }`
    - regra: se existir conversa `open` do mesmo `userId` ou `anonChatId`,
      reutilizar; senão criar nova; adicionar participante; opcionalmente criar
      primeira mensagem.
    - retorna: `{ conversation, participants?, lastMessage? }`
  - `GET /conversations?status=open|pending|closed&assignedTo=<agentId>&q=&limit=&cursor=`
    - paginação por cursor/`last_message_at`.
  - `GET /conversations/:id`
  - `PATCH /conversations/:id`
    - body: `{ status?, assignedAgentId? }`
  - `GET /conversations/:id/participants`
  - `POST /conversations/:id/participants`
    - body: `{ userId? | anonChatId?, kind }`

- Mensagens
  - `GET /conversations/:id/messages?after=&limit=` (timeline paginada asc)
  - `POST /conversations/:id/messages`
    - body:
      `{ senderId? | anonChatId?, senderRole, content, contentType?, replyTo?, attachments? }`
    - regra: valida participação; cria recibos (`delivered` para outros);
      atualiza `last_message_at`.
  - `POST /messages/:id/receipt`
    - body: `{ userId, status: 'read' | 'delivered' }`

- Anexos
  - `POST /conversations/:id/messages/attachments/sign`
    - body: `{ fileName, mime, size }` → retorna URL(s) assinadas (Supabase
      Storage)
  - `GET /attachments/:id` → metadata; download via Storage (URL assinada)

- Busca/Inbox do atendente
  - `GET /agents/:id/inbox?status=open|pending&limit=&cursor=` → lista conversas
    atribuídas, ordenadas por `last_message_at` desc.

Notas de segurança/RLS:

- Para visitantes (`anonChatId`), só acessa conversa se `anonChatId` participar
  dela. Para autenticado (`userId`), idem por participação.
- Agentes veem conversas atribuídas ou de sua equipe (se houver times no
  futuro).

---

## 6) Reconhecimento de usuário desconhecido (anônimo)

No web (`/chat`), já emitimos `chatId` (hash ip+ua) e/ou cookie próprio. O
backend aceitará `anonChatId` nos endpoints de criação/envio. O serviço irá:

1. Procurar conversa `open` para `anonChatId`; se não existir, criar conversa e
   participante `kind = 'end_user'` com `anon_chat_id`.
2. Enviar mensagens com `sender_role = 'user'` e apenas `sender_id = null`.
3. Se o visitante se autenticar no meio da conversa, o serviço pode vincular o
   `user_id` ao participante existente (migração de anônimo → autenticado).

---

## 7) Ajustes/Migrations

- Criar migrations SQL em `src/api/chat_message/data/migrations` para as novas
  tabelas e enums (conforme modelo do item 2).
- (Opcional) Migration em `src/api/user` se decidirmos introduzir `is_bot`/
  `is_anonymous`.

---

## 8) Plano de implementação (fases)

1. Modelagem e migrations
   - [ ] Criar enums e tabelas: `conversations`, `conversation_participants`,
         `messages`, `message_receipts`, `attachments`.
   - [ ] Índices: `messages(conversation_id, created_at)`,
         `conversations(status, last_message_at desc)`.

2. Camada `domain`
   - [ ] Entidades + validações (Conversation, Message, Attachment,
         Participant).
   - [ ] Repositórios (interfaces) para cada agregado.
   - [ ] Services: `conversation.service` (orquestra), `message.service`,
         `attachment.service` (assinaturas de upload).

3. Camada `data`
   - [ ] Models (record ↔ entidade) + Datasources (Supabase) para cada tabela.
   - [ ] Repositórios concretos.

4. Camada `presenter`
   - [ ] ViewModels e APIs Hono:
     - conversations.api.ts (CRUD + participants + inbox + timeline)
     - messages.api.ts (envio + recibos)
     - attachments.api.ts (assinaturas)
   - [ ] Fábricas em `presenter/index.ts` mantendo padrão do módulo.

5. Integração com `user`
   - [ ] Sem mudanças obrigatórias. Se optar por `is_bot`, criar migration e
         expor endpoint de consulta mínima (ex.: GET /user/agents?is_bot=true).

6. Compatibilidade e depreciação
   - [ ] Manter `chat_message` antigo funcionando por um tempo.
   - [ ] Expor endpoints novos em paths dedicados (`/conversations/*`).

7. Segurança (RLS/Policies, se Supabase)
   - [ ] Políticas baseadas em participação (userId ou anonChatId).
   - [ ] Agentes com permissão de leitura/escrita nas conversas atribuídas.

8. Observabilidade (opcional, fase 2)
   - [ ] `ai_runs` para registrar custos/latência/modelo quando o agente for IA.

---

## 9) Contratos iniciais (exemplos JSON)

- Criar conversa (visitante):

```json
POST /chat_message/conversations
{
  "anonChatId": "<hash-do-browser>",
  "channel": "web",
  "initialMessage": { "content": "Olá, preciso de ajuda" }
}
```

- Enviar mensagem em conversa existente:

```json
POST /chat_message/conversations/{id}/messages
{
  "anonChatId": "<hash-do-browser>",
  "senderRole": "user",
  "content": "Qual o prazo de entrega?"
}
```

- Inbox do agente:

```http
GET /chat_message/agents/{agentId}/inbox?status=open&cursor=...
```

---

## 10) Checklist de aderência à arquitetura

- [ ] Nada de regras de negócio em `presenter`/API.
- [ ] Regras no `service` (orquestração), repositórios apenas acessam dados.
- [ ] `data` não conhece `presenter`.
- [ ] Models validam e garantem round‑trip record ↔ entidade.
- [ ] Migrations versionadas no módulo `chat_message`.

---

## 11) Próximos passos imediatos

1. Aprovar o modelo/tabelas (item 2) e o fluxo para usuário anônimo. [feito]
2. Gerar/aplicar migrations em `src/api/chat_message/data/migrations`. [feito]
3. Implementar `conversation.service` com regras de criação/abertura por
   `userId` ou `anonChatId` e envio de mensagem inicial. [feito]
4. Entregar `conversations.api.ts` (POST/GET/PATCH) + `messages.api.ts`
   (POST/GET) com paginação. [feito]
5. Integração no web (chat/), em 3 etapas:
   - Etapa 1 — Deslogado: proxy SSR em `/api/chat/send` consumindo os novos
     endpoints de conversas (abre/recupera por `anonChatId` e envia mensagem),
     mantendo o formato de resposta para as islands. Incluídos logs detalhados e
     fallback de Authorization (env → request → Bearer ${SUPABASE_ANON_KEY}).
     [feito]
   - Etapa 2 — Logado: usuário permanece no `/chat` após login/cadastro; sidebar
     com “Nova conversa”, placeholder de “chats” e botão de perfil; reset de
     conversa via evento `chat:reset` e cookie; envio autenticado segue pelo
     proxy. [parcialmente feito]
   - Etapa 3 — Backoffice/Home: inbox do agente + timeline/resposta. [pendente]
6. Serviço de anexos (assinatura + upload) após conversação. [pendente]

---

## 12) Progresso até aqui (resumo)

- API (chat_message)
  - Novas tabelas aplicadas: `chat_conversations`,
    `chat_conversation_participants` (PK corrigida e índices únicos
    condicionais), `chat_conversation_messages`, `chat_message_receipts`,
    `chat_message_attachments`. [feito]
  - Camadas prontas: `Conversation`/`ConversationMessage` (domain), models,
    datasource/repository (data), `ConversationService` (service), rotas Hono
    para abrir/pegar/atualizar conversa e listar/enviar mensagens (presenter).
    [feito]

- Web (chat/)
  - Etapa 1 (deslogado): endpoint SSR `/api/chat/send` agora é proxy para a API
    de conversas; cria/recupera conversa por `anonChatId`, envia mensagens e
    mantém shape esperado pelo front. Logs de request/response + fallback de
    auth. [feito]
  - Etapa 2 (logado):
    - Fluxo de login/cadastro mantém usuário em `/chat` (redirecionamentos do
      modal de auth atualizados). [feito]
    - Sidebar do chat (island `ChatSidebar.client.tsx`) aparece quando
      autenticado com botão “Nova conversa” (limpa cookie `chat_cid` e dispara
      `chat:reset`), título “chats” e placeholder de listagem; botão de perfil
      no rodapé. [feito]
    - Islands de chat reagem a `chat:reset` (limpam timeline e restauram hero).
      [feito]

---

## 13) Pendente / Próximos passos

- Etapa 2 (completar)
  - Navbar no `/chat`: ocultar CTAs “Entrar”/“Cadastrar-se gratuitamente” para
    autenticados, mantendo apenas o ícone de informações (link `/site`).
    (Solução sugerida: island leve que esconde `[data-login-modal-open]` quando
    autenticado, ou ajuste direto em `ResponsiveNavbar.client.tsx`). [pendente]
  - Identificação explícita das mensagens autenticadas no front (exibir autor
    “Você”/“Atendente”), ligando a timeline ao GET
    `/chat_message/conversations/:id/messages`. [pendente]
  - Lista de chats do usuário no sidebar: implementar GET de conversas do
    usuário e conectar o island. [pendente]
  - Migrar conversa anon → user ao logar (participante) quando necessário.
    [pendente]

- Etapa 3 — Backoffice/Home
  - Endpoint de inbox do agente (ordenado por `last_message_at` desc) e UI na
    Home; responder como `agent`. [pendente]

- Segurança (RLS)
  - Regras por participação (`userId`/`anonChatId`), agentes veem conversas
    atribuídas; policies no Storage para anexos. [pendente]

- Anexos
  - Endpoint de assinatura (Storage) + envio/preview no chat. [pendente]

- Observabilidade (fase 2)
  - `ai_runs` para telemetria/custos de respostas de IA. [pendente]
