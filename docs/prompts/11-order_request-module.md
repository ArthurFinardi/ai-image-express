# Objetivo

Construir o modulo `order_request` completo (domain, data, presenter, deploy)
utilizando Supabase e padroes do projeto.

# Passos

1. Confirme com o solicitante que o backend e `supabase` e use
   `assets/models/order_request.json` para mapear campos (`customerId`,
   `productId`, `status`, `amountCents`, `items`, `notes`, timestamps).
2. **Domain**
   - `domain/entities/order_request.ts`: implemente entidade, payloads
     `CreateOrderRequest`/`UpdateOrderRequest`, lista de `OrderRequestItem`,
     validando status, valores positivos e itens com `result` /
     `createAppError`.
   - `domain/repositories/IOrderRequest.repository.ts`: metodos padrao
     (`findById`, `findByName`, `list`, `create`, `update`, `deactivate`).
   - `domain/services/order_request.service.ts`: interface `OrderRequestService`
     e implementacao `OrderRequestServiceImpl` validando `id` e termo de busca.
   - Garanta barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data**
   - `data/model/order_request.model.ts`: converte entidade ↔ registro Supabase
     (`customer_id`, `status`, `items` json) e oferece `fromEntity`,
     `fromRecord`, `fromJson`, `toEntity`, `toJson`, `toRecord`.
   - `data/datasource/order_request.datasource.ts`: usa
     `SupabaseClientProvider`, tabela `order_requests`, implementando metodos
     padrao; `findByName` usa `ilike` em `notes` filtrando `active = true`.
   - `data/repositories/order_request.repository.ts`: traduz modelos ↔ entidades
     utilizando `OrderRequest.create`/`update`; `deactivate` ajusta `active`
     para `false`.
   - `data/migrations/order_request.migration_01.sql`: cria tabela com campos
     principais, `items` jsonb, indices para `customer_id`, `status`, `active`.
   - Inclua barrels (`model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`).
4. **Presenter**
   - `order_request.viewmodel.ts`: adapta `OrderRequestService` para a API.
   - `order_request.openapi.ts`: documento OpenAPI com rotas `/`, `/search`,
     `/:id`, schemas `OrderRequest`, `OrderRequestItem`, `CreateOrderRequest`,
     `UpdateOrderRequest`.
   - `order_request.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`,
     `POST /`, `PUT /:id`, `DELETE /:id`) usando `createOpenApiDocs`.
   - `presenter/index.ts`: encadeia datasource → repository → service →
     viewmodel → api e exporta `createOrderRequestModule`.
5. **Raiz do modulo**
   - `src/modules/order_request/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, monta `Hono` e reescreve prefixo
     `/order_request`.
   - `task.ts`: executa API local (`deno task order_request`) e permite
     `--deploy`/`--migrations`, delegando para o script raiz:
     `./deploy.script order_request <flag>`.
   - `deploy.script` (raiz): roda `deno fmt --check`, `deno lint`,
     `deno check`, prepara diretório temporario com a migration mais recente e
     executa `supabase db push`; com `--deploy` tambem chama
     `supabase functions deploy order_request`.
   - Atualize `deno.json` com a task:
     ```json
     "order_request": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/order_request/task.ts"
     ```
6. **CI/CD**
   - Crie `.github/workflows/order_request-deploy.yml` com gatilhos `push` em
     `main` filtrando `src/modules/order_request/**` e `workflow_dispatch`.
   - Workflow deve rodar: checkout, `denoland/setup-deno@v1` (`2.5.4`),
     `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com secrets
     (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`) e executar
     `deno task order_request --deploy` exportando `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/order_request`
2. `deno lint src/modules/order_request`
3. `deno check src/modules/order_request/index.ts`
4. `deno task order_request`
5. `deno task order_request --deploy`
