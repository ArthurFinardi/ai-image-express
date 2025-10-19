# Objetivo

Reproduzir o modulo `customer_summary` completo (domain, data, presenter,
deploy) com backend Supabase seguindo o prompt 7.

# Passos

1. Confirme com o solicitante backend `supabase` e utilize
   `assets/models/v_customer_summary.json` mapeando campos (`customerId`,
   `name`, `email`, `totalOrders`, `lastOrderAt`). Adicione `active`,
   `createdAt`, `updatedAt` conforme padrao.
2. **Domain (`src/modules/customer_summary/domain/`)**
   - `entities/customer_summary.ts`: defina snapshot, payloads
     `CreateCustomerSummaryRequest`, `UpdateCustomerSummaryRequest` e entidade
     `CustomerSummary` com validacoes de email, total nao negativo e datas
     usando `result`/`createAppError`.
   - `repositories/ICustomerSummary.repository.ts`: metodos padrao (`findById`,
     `findByName`, `list`, `create`, `update`, `deactivate`).
   - `services/customer_summary.service.ts`: interface `CustomerSummaryService`
     e implementacao validando `id`/`term` antes de delegar ao repositorio.
   - Garanta barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data (`src/modules/customer_summary/data/`)**
   - `model/customer_summary.model.ts`: converte entidade ↔ registro Supabase
     (`customer_id`, `total_orders`, `last_order_at`) com helpers `fromEntity`,
     `fromRecord`, `fromJson`, `toEntity`, `toJson`, `toRecord`.
   - `datasource/customer_summary.datasource.ts`: utiliza
     `SupabaseClientProvider`, tabela `customer_summary`, e implementa metodos
     padrao filtrando `active = true` e `ilike` em `name`.
   - `repositories/customer_summary.repository.ts`: traduz modelos ↔ entidades e
     reutiliza `CustomerSummary.create`/`update`; `deactivate` marca
     `active = false`.
   - `data/migrations/customer_summary.migration_01.sql`: cria tabela com campos
     principais, indices para `customer_id`, `active`, `lower(name)`.
   - Inclua barrels `model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`.
4. **Presenter (`src/modules/customer_summary/presenter/`)**
   - `customer_summary.viewmodel.ts`: adapta `CustomerSummaryService` para a
     API.
   - `customer_summary.openapi.ts`: documento OpenAPI com rotas `/`, `/search`,
     `/:id`, schemas `CustomerSummary`, `CreateCustomerSummaryRequest`,
     `UpdateCustomerSummaryRequest`.
   - `customer_summary.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`,
     `POST /`, `PUT /:id`, `DELETE /:id`) integrando `createOpenApiDocs`.
   - `presenter/index.ts`: cria bindings datasource → repository → service →
     viewmodel → api e exporta `createCustomerSummaryModule`.
5. **Raiz do modulo**
   - `src/modules/customer_summary/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, monta `Hono` e trata prefixo `/customer_summary`.
   - `task.ts`: inicia API (`deno task customer_summary`) e suporta `--deploy`
     e `--migrations`, encaminhando para `./deploy.script customer_summary
     <flag>`.
   - `deploy.script` (raiz): executa `deno fmt --check`, `deno lint`,
     `deno check`, prepara diretório temporario com a migration mais recente e
     roda `supabase db push`; com `--deploy` tambem aciona
     `supabase functions deploy customer_summary`.
   - Atualize `deno.json` com a task
     `"customer_summary": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/customer_summary/task.ts"`.
6. **CI/CD**
   - Crie `.github/workflows/customer_summary-deploy.yml` com gatilhos `push`
     (paths `src/modules/customer_summary/**`) e `workflow_dispatch`.
   - Workflow deve executar checkout, `denoland/setup-deno@v1` (2.5.4),
     `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com secrets
     (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`) e rodar
     `deno task customer_summary --deploy` com `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/customer_summary`
2. `deno lint src/modules/customer_summary`
3. `deno check src/modules/customer_summary/index.ts`
4. `deno task customer_summary`
5. `deno task customer_summary --deploy`
