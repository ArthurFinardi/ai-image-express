# Objetivo

Reproduzir o modulo `product_summary` completo (domain, data, presenter, deploy)
com backend Supabase utilizando o modelo `assets/models/v_product_summary.json`.

# Passos

1. Confirme com o solicitante que o backend e `supabase` e derive do modelo os
   campos (`productId`, `title`, `active`, `totalOrders`, `revenueCents`)
   adicionando `id`, `createdAt`, `updatedAt`.
2. **Domain (`src/modules/product_summary/domain/`)**
   - `entities/product_summary.ts`: defina snapshot e payloads
     `CreateProductSummaryRequest`, `UpdateProductSummaryRequest`, implementando
     `ProductSummary` com validacoes para titulo, totais e receita (>= 0)
     utilizando `result` / `createAppError`.
   - `repositories/IProductSummary.repository.ts`: inclua metodos padrao
     (`findById`, `findByName`, `list`, `create`, `update`, `deactivate`).
   - `services/product_summary.service.ts`: interface `ProductSummaryService` e
     implementacao `ProductSummaryServiceImpl` validando `id`/`term` antes de
     delegar ao repositorio.
   - Garanta barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data (`src/modules/product_summary/data/`)**
   - `model/product_summary.model.ts`: converte entre entidade ↔ registro
     Supabase (`product_id`, `total_orders`, `revenue_cents`) com helpers
     `fromEntity`, `fromRecord`, `fromJson`, `toEntity`, `toJson`, `toRecord`.
   - `datasource/product_summary.datasource.ts`: usa `SupabaseClientProvider`,
     tabela `product_summary`, filtra `active = true` em `findByName`/`list`
     (busca por `title` via `ilike`).
   - `repositories/product_summary.repository.ts`: converte modelos ↔ entidades
     usando `ProductSummary.create`/`update`; `deactivate` apenas marca
     `active = false`.
   - `data/migrations/product_summary.migration_01.sql`: cria tabela com campos
     principais, indices (`product_id`, `active`, `lower(title)`).
   - Inclua barrels (`model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`).
4. **Presenter (`src/modules/product_summary/presenter/`)**
   - `product_summary.viewmodel.ts`: adapta o servico para consumo HTTP.
   - `product_summary.openapi.ts`: documento OpenAPI descrevendo rotas `/`,
     `/search`, `/:id`, schemas `ProductSummary`, `CreateProductSummaryRequest`,
     `UpdateProductSummaryRequest`.
   - `product_summary.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`,
     `POST /`, `PUT /:id`, `DELETE /:id`) integrando `createOpenApiDocs`.
   - `presenter/index.ts`: monta bindings datasource → repository → service →
     viewmodel → api e exporta `createProductSummaryModule`.
5. **Raiz do modulo**
   - `src/modules/product_summary/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, monta `Hono` e reescreve prefixo
     `/product_summary`.
   - `task.ts`: inicia API (`deno task product_summary`) e suporta
     `--deploy`/`--migrations`, delegando para `./deploy.script product_summary
     <flag>`.
   - `deploy.script` (raiz): executa `deno fmt --check`, `deno lint`,
     `deno check`, prepara diretorio temporario com a migration mais recente e
     roda `supabase db push`; com `--deploy`, tambem executa
     `supabase functions deploy product_summary`.
   - Atualize `deno.json` adicionando a task:
     ```json
     "product_summary": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/product_summary/task.ts"
     ```
6. **CI/CD**
   - Crie `.github/workflows/product_summary-deploy.yml` com gatilhos `push`
     (paths `src/modules/product_summary/**`) e `workflow_dispatch`.
   - Workflow deve executar: checkout, `denoland/setup-deno@v1` (2.5.4),
     `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com secrets
     (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`) e rodar
     `deno task product_summary --deploy` exportando `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/product_summary`
2. `deno lint src/modules/product_summary`
3. `deno check src/modules/product_summary/index.ts`
4. `deno task product_summary`
5. `deno task product_summary --deploy`
