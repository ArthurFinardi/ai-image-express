# Objetivo

Orientar a criacao de um novo modulo de API completo (domain, data, presenter)
seguindo os padroes atuais do projeto, incluindo script de deploy, `index.ts` e
`task.ts`.

# Passos

1. Pergunte ao solicitante:
   - Nome do modulo / entidade (ex.: `products`, `customers`).
   - Tipo de backend desejado: `supabase` ou `http`.

2. Verifique em `assets/models/<nome>.json`:
   - Se existir, utilize os campos do JSON como base para a entidade (campos
     camelCase, convertidos de snake_case se houver).
   - Se nao existir, crie entidade com apenas `id: string` e campos adicionais
     conforme especificado pelo solicitante (ou somente `id` se nenhum).

3. **Metodos padrao do modulo**
   - Toda a pilha (datasource → repository → service → viewmodel → API) deve
     implementar os seguintes metodos:
     - `findById(id: string)`
     - `findByName(name: string)` (busca parcial case insensitive)
     - `list()` (ou `listAll` no service, `list` na API) retornando apenas itens ativos
     - `create(payload)`
     - `update(payload)`
     - `deactivate(id)` (delete logico: mantem o registro, apenas marca como inativo)
   - Todos os metodos que retornam colecoes devem filtrar registros por
     `active = true`, exceto quando a regra de negocio exigir diferente. O
     endpoint `deactivate` nao remove dados, apenas ajusta a flag `active`.

4. **Etapa 1 – Domain**
   - Criar os arquivos:
     - `src/modules/<nome>/domain/entities/<nome>.ts`
       - Definir `Snapshot`, payloads `Create`, `Update` e a entidade com
         validacoes.
       - Implementar `create`, `restore`, `update` dentro da entidade usando o
         helper `result`.
     - `src/modules/<nome>/domain/repositories/I<Nome>.repository.ts`
       - Declarar metodos padrao (veja etapa 3) retornando `Result<...>`.
     - `src/modules/<nome>/domain/services/<nome>.service.ts`
       - Expor a interface do servico `I<nome>Service` com metodos padrao.
       - Implementar `<nome>Service` (ou equivalente) delegando ao
         repositorio e validando entradas (`find/list` apenas ativos).
     - Barrels:
       - `src/modules/<nome>/domain/entities/index.ts`
       - `src/modules/<nome>/domain/repositories/index.ts`
       - `src/modules/<nome>/domain/services/index.ts`
       - `src/modules/<nome>/domain/index.ts`

5. **Etapa 2 – Data**
   - Criar os arquivos:
     - `src/modules/<nome>/data/model/<nome>.model.ts`
       - Deve expor metodos `toEntity`, `fromEntity`, `toJson`, `fromJson` para
         conversao completa (utilize os helpers de serializacao em
         `src/core/helpers/json.helper.ts`).
       - Mapeia snapshots ↔ registros, garantindo campos `active`,
         timestamps e consistencia com o dominio.
     - `src/modules/<nome>/data/datasource/<nome>.datasource.ts`
       - Se o backend for **Supabase**, utilize `SupabaseClientFactory` /
         `SupabaseClientProvider` e `supabase_client.ts` (barrel
         `src/core/infra/supabase/index.ts`).
       - Se for **HTTP**, utilize `src/core/infra/http/http.client.ts`
         (criar adaptadores adicionais se necessario).
       - Implementar metodos padrao (`findById`, `findByName`, `list`,
         `insert`, `update`) sempre filtrando registros `active` nas consultas
         de listagem/busca.
       - `findByName` deve usar `ilike` (quando Supabase) com pattern
         `%<term>%` escapado.
       - `deactivate` acontece via `update` (ajustando flag `active`), nunca
         delete fisico.
     - `src/modules/<nome>/data/repositories/<nome>.repository.ts`
       - Converte model ↔ entidade e garante retorno `Result`.
     - Barrels:
       - `src/modules/<nome>/data/model/index.ts`
       - `src/modules/<nome>/data/datasource/index.ts`
       - `src/modules/<nome>/data/repositories/index.ts`
       - `src/modules/<nome>/data/index.ts`
     - Migration inicial:
       - `src/modules/<nome>/data/migrations/<nome>.migration_01.sql` (tabela
         com colunas basicas + `active`, `created_at`, `updated_at`)

6. **Etapa 3 – Presenter**
   - Criar os arquivos:
     - `src/modules/<nome>/presenter/<nome>.viewmodel.ts`
       - Expor interface com metodos padrao (`list`, `get`, `findByName`,
         `create`, `update`, `deactivate`) delegando ao service.
     - `src/modules/<nome>/presenter/<nome>.api.ts`
       - Construir rotas `GET /`, `GET /search`, `GET /:id`, `POST /`, `PUT /:id`,
         `DELETE /:id`.
       - `GET /` e `/search` retornam apenas ativos; `/search` aceita `name` ou
         `q` como termo parcial.
     - `src/modules/<nome>/presenter/index.ts`
       - Monta bindings (datasource → repository → service → viewmodel → API).

7. **Etapa 4 – Root e utilitarios**
   - `src/modules/<nome>/index.ts`: chama `create<Nome>Module`, aplica
     `createLoggerMiddleware`, inicia `Deno.serve(api.fetch)` quando
     `import.meta.main` (porta `PORT` ou 8080).
   - `src/modules/<nome>/deploy.script`: script detalhado (fmt, lint, checks,
     migrations, deploy Supabase). Incluir tolerancia quando migrations ja
     estiverem aplicadas (ver exemplo de `products`).
   - `src/modules/<nome>/task.ts`: aceita `--deploy`, aplica middleware de logs,
     levanta `Deno.serve` na porta 8080 (libera a porta se ocupada) e, quando em
     modo deploy, chama o script.

8. **Regras gerais**
   - Comentarios/doc: cada classe e metodo principal deve conter comentarios em
     portugues BR sem acentos e blocos `Exemplo de uso`.
   - Sempre utilize o helper `result` para retorno de sucesso/erro em
     datasource, repositorio e servico.
   - Datasource:
     - Se o backend for `supabase`, use `SupabaseClientFactory` /
       `SupabaseClientProvider` (barrel `src/core/infra/index.ts`).
     - Para `http`, use o cliente correspondente em
       `src/core/infra/http/` (crie stubs se necessario).
   - Middleware de logs: `index.ts` e `task.ts` devem sempre aplicar
     `createLoggerMiddleware`.

9. **Padrao do deploy script**
   - Arquivo `src/modules/<nome>/deploy.script` deve seguir esta ordem:
   1. Defina `ROOT`, `MODULE_DIR`, `MIGRATIONS_DIR` (e, se necessário, diretórios temporários).
   2. Execute `deno fmt --check src`, `deno lint src`, `deno check` nos arquivos principais do módulo.
   3. Liste migrations em `src/modules/<nome>/data/migrations` e valide que existe ao menos uma.
   4. Pegue a migration mais recente (`latest_migration`).
   5. Se `SUPABASE_PROJECT_ID` estiver definido, execute `supabase link --project-ref ...` (opcionalmente em um workdir temporário se precisar copiar migrations).
   6. Copie/aplique a migration conforme necessidade (ex.: via diretório temporário + `supabase db push`).
   7. Por fim, `supabase functions deploy <nome>`.

9. Atualize `deno.json` adicionando a task `${nome}` no formato:
   ```json
   "${nome}": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/${nome}/task.ts"
   ```

10. Integre a documentacao OpenAPI reutilizando `src/core/openapi/`:
   - Crie `src/modules/<nome>/presenter/<nome>.openapi.ts` exportando um objeto `...OpenApiDocument` (use `as const`) descrevendo endpoints, esquemas e respostas.
   - No arquivo `presenter/<nome>.api.ts`, importe `createOpenApiDocs` de `src/core/openapi/openapi.ts` (via barrel `src/core/index.ts`) e o documento criado acima.
   - Dentro da funcao `create<Nome>Api`, instancie `createOpenApiDocs({ title: "<Nome> API", specUrl: "./openapi.json" })`.
   - Adicione as rotas:
     - `app.get("/openapi.json", ...)` retornando o documento com `c.json`.
     - `app.get("/scalar", docs.scalar)` e `app.get("/swagger", docs.swagger)`; use caminhos simples sem o prefixo `/docs/`.
   - Garanta que o bundle exportado por `createOpenApiDocs` esteja acessivel a partir do modulo via `src/core/index.ts`.

# Checagem

- Garanta que barrels (`index.ts`) existam em cada pasta.
- Validate `deno check` nos arquivos principais.
- Confirme que imports utilizam apenas os barrels (`../../core/index.ts`, etc.).
- Assegure que `deno task <nome>` levanta a API local e
  `deno task <nome> --deploy` roda o script de deploy.
