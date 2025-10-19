# Objetivo

Reproduzir o modulo `agent` completo (domain, data, presenter, deploy) usando
Supabase e o modelo `assets/models/agent.json`.

# Passos

1. Confirme backend `supabase` e derive do modelo os campos (`id`, `name`,
   `prompt`, `active`, `createdAt`, `updatedAt`).
2. **Domain (`src/modules/agent/domain/`)**
   - `entities/agent.ts`: defina snapshot e payloads `CreateAgentRequest`,
     `UpdateAgentRequest`, implementando `Agent` com validacao de nome e prompt
     utilizando `result` / `createAppError`.
   - `repositories/IAgent.repository.ts`: metodos padrao (`findById`,
     `findByName`, `list`, `create`, `update`, `deactivate`).
   - `services/agent.service.ts`: interface `AgentService` e implementacao
     `AgentServiceImpl` validando `id`/`term` antes de chamar o repositorio.
   - Garanta barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data (`src/modules/agent/data/`)**
   - `model/agent.model.ts`: converte entidade ↔ registro Supabase (`prompt`,
     `active`) com helpers `fromEntity`, `fromRecord`, `fromJson`, `toEntity`,
     `toJson`, `toRecord`.
   - `datasource/agent.datasource.ts`: usa `SupabaseClientProvider`, tabela
     `agents`, implementando metodos padrao com filtro `active = true` e busca
     por nome via `ilike`.
   - `repositories/agent.repository.ts`: converte `AgentModel` ↔ entidade e
     reutiliza `Agent.create`/`update`; `deactivate` apenas marca
     `active = false`.
   - `data/migrations/agent.migration_01.sql`: cria tabela `agents` com campos
     principais e indices (`active`, `lower(name)`).
   - Inclua barrels `model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`.
4. **Presenter (`src/modules/agent/presenter/`)**
   - `agent.viewmodel.ts`: adapta `AgentService` para consumo HTTP.
   - `agent.openapi.ts`: documento OpenAPI descrevendo rotas `/`, `/search`,
     `/:id`, schemas `Agent`, `CreateAgentRequest`, `UpdateAgentRequest`.
   - `agent.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`, `POST /`,
     `PUT /:id`, `DELETE /:id`) utilizando `createOpenApiDocs`.
   - `presenter/index.ts`: cria bindings datasource → repository → service →
     viewmodel → api e exporta `createAgentModule`.
5. **Raiz do modulo**
   - `src/modules/agent/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, monta `Hono` e reescreve prefixo `/agent`.
   - `task.ts`: inicia API local (`deno task agent`) e suporta
     `--deploy`/`--migrations`, chamando `./deploy.script agent <flag>`.
   - `deploy.script` (raiz): executa `deno fmt --check`, `deno lint`,
     `deno check`, prepara pasta temporaria com a migration mais recente e roda
     `supabase db push`; com `--deploy`, tambem chama
     `supabase functions deploy agent`.
   - Atualize `deno.json` adicionando:
     ```json
     "agent": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/agent/task.ts"
     ```
6. **CI/CD**
   - Crie `.github/workflows/agent-deploy.yml` com gatilhos `push` (paths
     `src/modules/agent/**`) e `workflow_dispatch`.
   - Workflow deve executar: checkout, `denoland/setup-deno@v1` (2.5.4),
     `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com secrets
     (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`) e rodar
     `deno task agent --deploy` exportando `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/agent`
2. `deno lint src/modules/agent`
3. `deno check src/modules/agent/index.ts`
4. `deno task agent`
5. `deno task agent --deploy`
