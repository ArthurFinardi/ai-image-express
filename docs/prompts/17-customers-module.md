# Objetivo

Reproduzir o modulo `customers` completo (domain, data, presenter, deploy)
usando Supabase e pipeline de deploy dedicado.

# Passos

1. Confirme com o solicitante o backend `supabase` e reutilize
   `assets/models/customer.json` para mapear campos (`externalRef`, `name`,
   `email`, `phone`, `active`, timestamps).
2. **Domain**
   - `domain/entities/customer.ts`: implemente `CustomerSnapshot`, payloads
     `CreateCustomerRequest`, `UpdateCustomerRequest` e classe `Customer` com
     `create`, `restore`, `update` validando referencias externas, email e
     telefone usando `result` / `createAppError`.
   - `domain/repositories/ICustomer.repository.ts`: defina metodos (`findById`,
     `findByName`, `list`, `create`, `update`, `deactivate`) retornando
     `Result`.
   - `domain/services/customer.service.ts`: interface `CustomerService` e
     implementacao `CustomerServiceImpl` validando `id`/`term` antes de delegar
     ao repositorio.
   - Garanta barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data**
   - `data/model/customer.model.ts`: mapeia entidade ↔ registro (`external_ref`)
     e provê `fromEntity`, `fromRecord`, `fromJson`, `toEntity`, `toJson`,
     `toRecord`.
   - `data/datasource/customer.datasource.ts`: usa `SupabaseClientProvider`,
     tabela `customers` e metodos padrao; `findByName` com `ilike` em `name`
     filtrando `active = true`; `list` idem ordenando por `name`.
   - `data/repositories/customer.repository.ts`: converte `CustomerModel` ↔
     entidade, utiliza `Customer.create`/`update` e `Result` em toda a cadeia;
     `deactivate` altera `active` para `false`.
   - `data/migrations/customer.migration_01.sql`: tabela `customers` (campos
     base + `active`, timestamps) e indices `external_ref`, `active`,
     `lower(name)`.
   - Inclua barrels `model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`.
4. **Presenter**
   - `customer.viewmodel.ts`: adapta o `CustomerService` para consumo da API.
   - `customer.openapi.ts`: documento OpenAPI com rotas `/`, `/search`, `/:id`,
     schemas `Customer`, `CreateCustomerRequest`, `UpdateCustomerRequest`.
   - `customer.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`,
     `POST /`, `PUT /:id`, `DELETE /:id`) utilizando `createOpenApiDocs`.
   - `presenter/index.ts`: monta bindings datasource → repository → service →
     viewmodel → api e exporta `createCustomerModule`.
5. **Raiz do modulo**
   - `src/modules/customers/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, cria `Hono` raiz e reescreve requests
     `"/customers"` para `/`.
   - `task.ts`: inicia API local (`deno task customers`) e suporta
     `--deploy`/`--migrations`, chamando `./deploy.script customers <flag>`.
   - `deploy.script` (raiz): executa `deno fmt --check`, `deno lint`,
     `deno check` nos arquivos do modulo, prepara diretorio temporario com a
     migration mais recente e roda `supabase db push`; com `--deploy`, roda
     `supabase functions deploy customers`.
   - Atualize `deno.json` adicionando a task:
     ```json
     "customers": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/customers/task.ts"
     ```
6. **CI/CD**
   - Crie `.github/workflows/customers-deploy.yml` (gatilhos `push` em `main`
     com `paths: src/modules/customers/**` e `workflow_dispatch`).
   - Workflow deve executar: checkout, `denoland/setup-deno@v1` (versao
     `2.5.4`), `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com
     secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`), e rodar
     `deno task customers --deploy` exportando `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/customers`
2. `deno lint src/modules/customers`
3. `deno check src/modules/customers/index.ts`
4. `deno task customers` (ver log `[customers] listening`)
5. `deno task customers --deploy` (aplica migration via Supabase CLI)
