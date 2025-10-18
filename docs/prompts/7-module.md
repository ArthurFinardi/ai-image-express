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

3. Estrutura a ser criada (respeitando diretivas de codigo, comentarios smart
   com exemplos e uso do helper `result` + middleware de logs):
   ## Domain
   - `src/modules/<nome>/domain/entities/<nome>.ts`
   - `src/modules/<nome>/domain/repositories/I<Nome>.repository.ts`
   - `src/modules/<nome>/domain/services/<nome>.service.ts`
   - `src/modules/<nome>/domain/entities/index.ts` (barrel)
   - `src/modules/<nome>/domain/repositories/index.ts`
   - `src/modules/<nome>/domain/services/index.ts`
   - `src/modules/<nome>/domain/index.ts`

   ## Data
   - `src/modules/<nome>/data/model/<nome>.model.ts`
   - `src/modules/<nome>/data/datasource/<nome>.datasource.ts`
   - `src/modules/<nome>/data/repositories/<nome>.repository.ts`
   - `src/modules/<nome>/data/model/index.ts`
   - `src/modules/<nome>/data/datasource/index.ts`
   - `src/modules/<nome>/data/repositories/index.ts`
   - `src/modules/<nome>/data/index.ts`
   - `src/modules/<nome>/data/migrations/<nome>.migration_01.sql` (estrutura
     inicial da tabela)

   ## Presenter
   - `src/modules/<nome>/presenter/<nome>.viewmodel.ts`
   - `src/modules/<nome>/presenter/<nome>.api.ts`
   - `src/modules/<nome>/presenter/index.ts`

   ## Root
   - `src/modules/<nome>/index.ts`: chama `create<Nome>Module`, injeta
     `createLoggerMiddleware` e inicia `Deno.serve(api.fetch)` quando
     `import.meta.main` (porta `PORT` ou 8080).
   - `src/modules/<nome>/deploy.script`: script detalhado (ver abaixo) para fmt,
     lint, checks, migrations e deploy Supabase.
   - `src/modules/<nome>/task.ts`: aceita `--deploy`, aplica middleware de logs,
     levanta `Deno.serve` na porta 8080 (libera a porta se ocupada).

4. Regras para o datasource:
   - Se a resposta do solicitante for `supabase`, utilize
     `SupabaseClientFactory`, `SupabaseClientProvider` de
     `src/core/infra/supabase/`.
   - Caso `http`, utilize o client correspondente em `src/core/infra/http/`
     (criar se inexistente; stub se necessario).

5. Middleware de logs:
   - Garantir que a function/module (`index.ts` e `task.ts`) use
     `createLoggerMiddleware`.

6. Comentarios/doc Smart:
   - Cada classe e metodo principal deve conter comentarios em portugues BR sem
     acentos, com blocos `Exemplo de uso`.
   - Todos os retornos de servicos/datasource/repositorio devem usar o helper
     `result`.

7. **Deploy script**: siga este padrão ao criar `src/modules/<nome>/deploy.script`:
   1. Defina `ROOT`, `MODULE_DIR`, `MIGRATIONS_DIR` (e, se necessário, diretórios temporários).
   2. Execute `deno fmt --check src`, `deno lint src`, `deno check` nos arquivos principais do módulo.
   3. Liste migrations em `src/modules/<nome>/data/migrations` e valide que existe ao menos uma.
   4. Pegue a migration mais recente (`latest_migration`).
   5. Se `SUPABASE_PROJECT_ID` estiver definido, execute `supabase link --project-ref ...` (opcionalmente em um workdir temporário se precisar copiar migrations).
   6. Copie/aplique a migration conforme necessidade (ex.: via diretório temporário + `supabase db push`).
   7. Por fim, `supabase functions deploy <nome>`.

8. Atualize `deno.json` adicionando a task `${nome}` no formato:
   ```json
   "${nome}": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/${nome}/task.ts"
   ```

9. Integre a documentacao OpenAPI reutilizando `src/core/openapi/`:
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
