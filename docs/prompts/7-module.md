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
   - `src/modules/<nome>/index.ts`:
     - Instancie o modulo (`create<Nome>Module`) e aplique `createLoggerMiddleware`.
     - Crie um `Hono` raiz e registre as rotas no caminho `/`.
     - Implemente um handler que reescreve qualquer prefixo `/<nome>` (necessario em Supabase Functions, onde a request chega como `/functions/v1/<nome>...`).
     - Exporte tanto o `app` quanto o handler (`<nome>Fetch`) para permitir reutilizacao.
     - Exemplo:
       ```ts
       import { Hono } from "../../deps.ts";
       import {
         loadSupabaseConfigFromEnv,
         SupabaseClientFactory,
       } from "../../core/infra/index.ts";
       import { createLoggerMiddleware } from "../../core/logger/index.ts";
       import { create<Nome>Module } from "./presenter/index.ts";

       const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
       const { api } = create<Nome>Module(provider);
       api.use("*", createLoggerMiddleware());

       const app = new Hono();
       app.route("/", api);

       const handleRequest = (request: Request) => {
         const url = new URL(request.url);
         if (url.pathname === "/<nome>" || url.pathname.startsWith("/<nome>/")) {
           const rewritten = new URL(request.url);
           rewritten.pathname = url.pathname.replace(/^\/<nome>/, "") || "/";
           return app.fetch(new Request(rewritten, request));
         }
         return app.fetch(request);
       };

       if (import.meta.main) {
         Deno.serve(handleRequest);
       }

       export { create<Nome>Module } from "./presenter/index.ts";
       export { app as <nome>App, handleRequest as <nome>Fetch };
       ```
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
   8. O código de deploy.script deve ser similar a este, ajustando apenas o nome correto para o modulo:  
   ```bash
    #!/usr/bin/env bash
    set -euo pipefail

    ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
    MODULE_DIR="$ROOT/src/modules/products"
    MIGRATIONS_DIR="$MODULE_DIR/data/migrations"

    cd "$ROOT"

    deno fmt --check src

    deno lint src

    deno check src/modules/products/index.ts

    deno check src/modules/products/presenter/product.api.ts

    deno check src/modules/products/presenter/product.viewmodel.ts

    deno check src/modules/products/presenter/index.ts

    deno check src/modules/products/data/datasource/product.datasource.ts

    deno check src/modules/products/data/repositories/product.repository.ts

    if [ ! -d "$MIGRATIONS_DIR" ]; then
      echo "Diretorio de migrations nao encontrado: $MIGRATIONS_DIR" >&2
      exit 1
    fi

    migrations=()
    while IFS= read -r file; do
      migrations+=("$file")
    done < <(find "$MIGRATIONS_DIR" -maxdepth 1 -type f -name "*.sql" | sort)

    if [ ${#migrations[@]} -eq 0 ]; then
      echo "Nenhuma migration encontrada em $MIGRATIONS_DIR" >&2
      exit 1
    fi

    echo "Migrations detectadas:" >&2
    printf ' - %s\n' "${migrations[@]}" >&2

    latest_migration="${migrations[${#migrations[@]}-1]}"

    echo "Migration mais recente detectada: $latest_migration" >&2
    TMP_SUPABASE_DIR=$(mktemp -d)
    trap 'rm -rf "$TMP_SUPABASE_DIR"' EXIT

    mkdir -p "$TMP_SUPABASE_DIR/supabase/migrations"
    timestamp=$(date +%Y%m%d%H%M%S)
    cp "$latest_migration" "$TMP_SUPABASE_DIR/supabase/migrations/${timestamp}__products.sql"

    # Copia recursos necessarios para o diretorio temporario
    cp -R "$ROOT/src" "$TMP_SUPABASE_DIR/src"
    cp "$ROOT/deno.json" "$TMP_SUPABASE_DIR/deno.json"
    [ -f "$ROOT/deno.lock" ] && cp "$ROOT/deno.lock" "$TMP_SUPABASE_DIR/deno.lock"

    mkdir -p "$TMP_SUPABASE_DIR/supabase/functions/products"
    cat > "$TMP_SUPABASE_DIR/supabase/functions/products/index.ts" <<'EOF'
    import {
      loadSupabaseConfigFromEnv,
      SupabaseClientFactory,
    } from "../../../src/core/infra/index.ts";
    import { createLoggerMiddleware } from "../../../src/core/logger/index.ts";
    import { createProductModule } from "../../../src/modules/products/presenter/index.ts";

    const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
    const { api } = createProductModule(provider);
    api.use("*", createLoggerMiddleware());

    Deno.serve(api.fetch);
    EOF

    if [ -n "${SUPABASE_PROJECT_ID:-}" ]; then
      echo "Linkando projeto Supabase ${SUPABASE_PROJECT_ID} (workdir temp)" >&2
      supabase link --project-ref "${SUPABASE_PROJECT_ID}" --workdir "$TMP_SUPABASE_DIR"
    fi

    set +e
    push_output=$(supabase db push --workdir "$TMP_SUPABASE_DIR" 2>&1)
    push_status=$?
    set -e

    if [ $push_status -ne 0 ]; then
      echo "$push_output"
      if echo "$push_output" | grep -q "Remote migration versions not found"; then
        echo "Aviso: migrations remotas ja foram aplicadas. Pulando etapa de migrations." >&2
      else
        echo "$push_output" >&2
        exit $push_status
      fi
    else
      echo "$push_output"
    fi

    echo "Deploy da function products" >&2
    supabase functions deploy products --workdir "$TMP_SUPABASE_DIR"
  ```

10. Atualize `deno.json` adicionando a task `${nome}` no formato:
   ```json
   "${nome}": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/${nome}/task.ts"
   ```

11. Integre a documentacao OpenAPI reutilizando `src/core/openapi/`:
   - Crie `src/modules/<nome>/presenter/<nome>.openapi.ts` exportando um objeto `...OpenApiDocument` (use `as const`) descrevendo endpoints, esquemas e respostas.
   - No arquivo `presenter/<nome>.api.ts`, importe `createOpenApiDocs` de `src/core/openapi/openapi.ts` (via barrel `src/core/index.ts`) e o documento criado acima.
   - Dentro da funcao `create<Nome>Api`, instancie `createOpenApiDocs({ title: "<Nome> API", specUrl: "./openapi.json" })`.
   - Adicione as rotas:
     - `app.get("/openapi.json", ...)` retornando o documento com `c.json`.
     - `app.get("/scalar", docs.scalar)` e `app.get("/swagger", docs.swagger)`; use caminhos simples sem o prefixo `/docs/`.
   - Garanta que o bundle exportado por `createOpenApiDocs` esteja acessivel a partir do modulo via `src/core/index.ts`.

12. **CI/CD**
    - Crie (ou atualize) o workflow `.github/workflows/<nome>-deploy.yml`. Caso ja exista para outro modulo, use-o como referencia e ajuste nomes/caminhos.
    - O workflow deve:
      1. Disparar em `push` para `main` somente quando arquivos `src/modules/<nome>/**` forem modificados (use filtro `paths`).
      2. Incluir `workflow_dispatch` para rodar manualmente.
      3. Etapas minimas:
         - `actions/checkout`.
         - `denoland/setup-deno@v1` com `deno-version: 2.5.4` (ou a versao atual usada no projeto).
         - `supabase/setup-cli@v1` para instalar o Supabase CLI.
         - Cache do `DENO_DIR` com `actions/cache`.
         - Passo que cria um `.env` temporario no runner com os secrets do repositorio.
         - Execucao de `deno task <nome> --deploy`.
    - Exemplo (substitua `<nome>` pelo nome real do modulo):
      ```yaml
      name: Deploy <Nome> Module

      on:
        push:
          branches: [main]
          paths:
            - "src/modules/<nome>/**"
        workflow_dispatch:

      jobs:
        deploy:
          runs-on: ubuntu-latest
          steps:
            - uses: actions/checkout@v4
            - uses: denoland/setup-deno@v1
              with:
                deno-version: 2.5.4
            - uses: supabase/setup-cli@v1
              with:
                version: latest
            - uses: actions/cache@v4
              with:
                path: ~/.cache/deno
                key: ${{ runner.os }}-deno-${{ hashFiles('deno.lock') }}
                restore-keys: |
                  ${{ runner.os }}-deno-
            - name: Create environment file
              run: |
                cat <<'EOF' > .env
                SUPABASE_URL=${{ secrets.SUPABASE_URL }}
                SUPABASE_ANON_KEY=${{ secrets.SUPABASE_ANON_KEY }}
                SUPABASE_SERVICE_ROLE_KEY=${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
                SUPABASE_PROJECT_ID=${{ secrets.SUPABASE_PROJECT_ID }}
                SUPABASE_DB_PASSWORD=${{ secrets.SUPABASE_DB_PASSWORD }}
                EOF
            - name: Deploy <nome>
              env:
                SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
                SUPABASE_PROJECT_ID: ${{ secrets.SUPABASE_PROJECT_ID }}
              run: deno task <nome> --deploy
      ```
    - Assegure-se de que os secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_DB_PASSWORD` estejam configurados no GitHub antes de habilitar o pipeline.

# Checagem

- Garanta que barrels (`index.ts`) existam em cada pasta.
- Validate `deno check` nos arquivos principais.
- Confirme que imports utilizam apenas os barrels (`../../core/index.ts`, etc.).
- Assegure que `deno task <nome>` levanta a API local e
  `deno task <nome> --deploy` roda o script de deploy.
