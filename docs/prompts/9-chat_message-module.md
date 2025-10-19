# Objetivo

Recriar o modulo `chat_message` completo (domain, data, presenter, deploy) com
integacao Supabase e automacao de deploy via GitHub Actions.

# Perguntas iniciais

1. Confirme que o backend alvo e `supabase`.
2. Utilize `assets/models/chat_message.json` para mapear campos base da entidade
   (converter snake_case para camelCase).

# Estrutura de arquivos

1. **Domain (`src/modules/chat_message/domain/`)**
   - `entities/chat_message.ts`: entidade com `create`, `restore`, `update` e
     validacoes para `customerId`, `orderId`, `role`, `content`, `audioUrl` e
     flags (`active`, datas). Use helper `result` e `createAppError`.
   - `repositories/IChatMessage.repository.ts`: define metodos padrao
     (`findById`, `findByName`, `list`, `create`, `update`, `deactivate`).
   - `services/chat_message.service.ts`: valida parametros (`id`, termo de
     busca) e delega ao repositorio. Exporte tambem interface
     `ChatMessageService`.
   - Garanta barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).

2. **Data (`src/modules/chat_message/data/`)**
   - `model/chat_message.model.ts`: converte entre entidade e registro Supabase.
     Inclui helpers `fromJson`, `toJson`, `toEntity`, `fromRecord`.
   - `datasource/chat_message.datasource.ts`: usa `SupabaseClientProvider` e
     tabela `chat_messages`. Metodos `findById`, `findByName` (ilike em
     `content`, apenas `active = true`), `list` (ordenado por `created_at`),
     `insert`, `update`. Trate erros via `createAppError`.
   - `repositories/chat_message.repository.ts`: traduz modelos para entidades e
     aplica `ChatMessage.create`/`update`. `deactivate` ajusta flag `active`.
   - `data/migrations/chat_message.migration_01.sql`: cria tabela
     `chat_messages` com campos (`id`, `customer_id`, `order_id`, `role`,
     `content`, `audio_url`, `active`, timestamps) e indices para `active` e
     `lower(content)`.
   - Inclua barrels (`model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`).

3. **Presenter (`src/modules/chat_message/presenter/`)**
   - `chat_message.viewmodel.ts`: adapta o servico para a API.
   - `chat_message.openapi.ts`: documento OpenAPI com rotas `/`, `/search`,
     `/:id`, incluindo schemas `ChatMessage`, `CreateChatMessageRequest`,
     `UpdateChatMessageRequest`.
   - `chat_message.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`,
     `POST /`, `PUT /:id`, `DELETE /:id`) utilizando `createOpenApiDocs`.
   - `presenter/index.ts`: conecta datasource → repository → service → viewmodel
     → api e exporta `createChatMessageModule`.

4. **Raiz do modulo**
   - `src/modules/chat_message/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, monta `Hono` raiz e reescreve requests com
     prefixo `/chat_message`.
   - `src/modules/chat_message/task.ts`: inicia API local
     (`deno task
     chat_message`) e executa deploy (`--deploy`) chamando
     script Bash.
   - `src/modules/chat_message/deploy.script`: roda checks (`deno fmt --check`,
     `deno lint`, `deno check`), prepara pasta temporaria com migracao mais
     recente e aciona `supabase db push` seguido de
     `supabase functions deploy
     chat_message`.
   - Atualize `deno.json` adicionando a task:
     ```json
     "chat_message": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/chat_message/task.ts"
     ```

5. **CI/CD**
   - Crie `.github/workflows/chat_message-deploy.yml` com triggers para `push`
     em `main` alterando `src/modules/chat_message/**` e `workflow_dispatch`.
   - Passos: `actions/checkout`, `denoland/setup-deno@v1`, `supabase/setup-cli`,
     cache `~/.cache/deno`, criar `.env` com secrets (`SUPABASE_URL`,
     `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PROJECT_ID`,
     `SUPABASE_DB_PASSWORD`) e executar `deno task chat_message --deploy`
     recebendo `SUPABASE_ACCESS_TOKEN` e `SUPABASE_PROJECT_ID`.

# Validacao final

1. `deno fmt src/modules/chat_message`
2. `deno lint src/modules/chat_message`
3. `deno check src/modules/chat_message/index.ts`
4. `deno task chat_message` (ver log `[chat_message] listening`)
5. `deno task chat_message --deploy` (requere Supabase CLI e variaveis)
