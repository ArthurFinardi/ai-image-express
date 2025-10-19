# Objetivo

Reproduzir o modulo `user` completo (domain, data, presenter, deploy) com
backend Supabase utilizando `assets/models/user.json`.

# Passos

1. Confirme backend `supabase` e derive campos (`name`, `email`, `roles`,
   `active`, `createdAt`, `updatedAt`, `lastLoginAt`).
2. **Domain (`src/modules/user/domain/`)**
   - `entities/user.ts`: defina snapshot e payloads `CreateUserRequest`,
     `UpdateUserRequest`, implementando `User` com validacoes de nome, email,
     roles e datas usando `result` / `createAppError`.
   - `repositories/IUser.repository.ts`: inclua metodos padrao (`findById`,
     `findByName`, `list`, `create`, `update`, `deactivate`).
   - `services/user.service.ts`: interface `UserService` e implementacao
     `UserServiceImpl` validando `id` e termo de busca.
   - Garanta barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data (`src/modules/user/data/`)**
   - `model/user.model.ts`: converte entidade ↔ registro Supabase (`roles`
     array) com helpers `fromEntity`, `fromRecord`, `fromJson`, `toEntity`,
     `toJson`, `toRecord`.
   - `datasource/user.datasource.ts`: usa `SupabaseClientProvider`, tabela
     `users`, implementando metodos padrao filtrando `active = true` e busca
     `ilike` em `name`.
   - `repositories/user.repository.ts`: converte `UserModel` ↔ entidade e usa
     `User.create`/`update`; `deactivate` marca `active = false`.
   - `data/migrations/user.migration_01.sql`: cria tabela `users` com indices
     (`email`, `active`, `lower(name)`).
   - Inclua barrels (`model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`).
4. **Presenter (`src/modules/user/presenter/`)**
   - `user.viewmodel.ts`: adapta `UserService` para a API.
   - `user.openapi.ts`: documento OpenAPI descrevendo rotas `/`, `/search`,
     `/:id`, schemas `User`, `CreateUserRequest`, `UpdateUserRequest`.
   - `user.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`, `POST /`,
     `PUT /:id`, `DELETE /:id`) integrando `createOpenApiDocs`.
   - `presenter/index.ts`: monta bindings datasource → repository → service →
     viewmodel → api e exporta `createUserModule`.
5. **Raiz do modulo**
   - `src/modules/user/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, monta `Hono` e reescreve prefixo `/user`.
   - `task.ts`: executa API (`deno task user`) e suporta
     `--deploy`/`--migrations`, chamando `./deploy.script user <flag>`.
   - `deploy.script` (raiz): roda `deno fmt --check`, `deno lint`,
     `deno check`, prepara pasta temporaria com migracao e executa
     `supabase db push`; com `--deploy`, tambem publica `supabase functions
     deploy user`.
   - Atualize `deno.json` adicionando
     `"user": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/user/task.ts"`.
6. **CI/CD**
   - Crie `.github/workflows/user-deploy.yml` com gatilhos `push` (paths
     `src/modules/user/**`) e `workflow_dispatch`.
   - Workflow deve executar: checkout, `denoland/setup-deno@v1` (2.5.4),
     `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com secrets
     (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`) e rodar
     `deno task user --deploy` exportando `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/user`
2. `deno lint src/modules/user`
3. `deno check src/modules/user/index.ts`
4. `deno task user`
5. `deno task user --deploy`
