# Objetivo

Criar o modulo `order_counters` completo (domain, data, presenter, deploy)
usando Supabase e padroes do projeto.

# Passos

1. Confirme backend `supabase` e utilize `assets/models/v_order_counters.json`
   para mapear campos (`status`, `totalOrders`, `totalAmountCents`). Adicione
   `id`, `active`, `createdAt`, `updatedAt`.
2. **Domain (`src/modules/order_counters/domain/`)**
   - `entities/order_counters.ts`: defina snapshot, payloads
     `CreateOrderCountersRequest`, `UpdateOrderCountersRequest`, valores de
     status e entidade `OrderCounters` com validacoes (status permitido, totais
     > = 0) usando `result` / `createAppError`.
   - `repositories/IOrderCounters.repository.ts`: metodos padrao (`findById`,
     `findByName`, `list`, `create`, `update`, `deactivate`).
   - `services/order_counters.service.ts`: interface `OrderCountersService` e
     implementacao `OrderCountersServiceImpl` validando `id` e termo de busca
     antes de delegar ao repositorio.
   - Crie barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data (`src/modules/order_counters/data/`)**
   - `model/order_counters.model.ts`: converte entidade ↔ registro Supabase
     (`status`, `total_orders`, `total_amount_cents`) incluindo helpers
     `fromEntity`, `fromRecord`, `fromJson`, `toEntity`, `toJson`, `toRecord`.
   - `datasource/order_counters.datasource.ts`: usa `SupabaseClientProvider`,
     tabela `order_counters`, filtra `active = true`, busca com `ilike` em
     `status` e implementa metodos padrao.
   - `repositories/order_counters.repository.ts`: converte `OrderCountersModel`
     ↔ entidade reutilizando `OrderCounters.create`/`update`; `deactivate` marca
     `active` como `false`.
   - `data/migrations/order_counters.migration_01.sql`: cria tabela
     `order_counters` com campos principais e indices (`status`, `active`).
   - Inclua barrels `model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`.
4. **Presenter (`src/modules/order_counters/presenter/`)**
   - `order_counters.viewmodel.ts`: adapta `OrderCountersService` para uso pela
     API.
   - `order_counters.openapi.ts`: documento OpenAPI com rotas `/`, `/search`,
     `/:id`, schemas `OrderCounters`, `CreateOrderCountersRequest`,
     `UpdateOrderCountersRequest`.
   - `order_counters.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`,
     `POST /`, `PUT /:id`, `DELETE /:id`) usando `createOpenApiDocs`.
   - `presenter/index.ts`: monta bindings datasource → repository → service →
     viewmodel → api e exporta `createOrderCountersModule`.
5. **Raiz do modulo**
   - `src/modules/order_counters/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, monta `Hono` e reescreve prefixo
     `/order_counters`.
   - `task.ts`: executa API (`deno task order_counters`) e suporta
     `--deploy`/`--migrations`, chamando `./deploy.script order_counters
     <flag>`.
   - `deploy.script` (raiz): executa `deno fmt --check`, `deno lint`,
     `deno check`, prepara pasta temporaria com a migration mais recente e roda
     `supabase db push`; com `--deploy`, dispara `supabase functions deploy
     order_counters`.
   - Atualize `deno.json` adicionando a task:
     ```json
     "order_counters": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/order_counters/task.ts"
     ```
6. **CI/CD**
   - Crie `.github/workflows/order_counters-deploy.yml` com gatilhos `push`
     (paths `src/modules/order_counters/**`) e `workflow_dispatch`.
   - Workflow deve rodar: checkout, `denoland/setup-deno@v1` (2.5.4),
     `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com secrets
     (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`) e executar
     `deno task order_counters --deploy` exportando `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/order_counters`
2. `deno lint src/modules/order_counters`
3. `deno check src/modules/order_counters/index.ts`
4. `deno task order_counters`
5. `deno task order_counters --deploy`
