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
   - `src/modules/<nome>/index.ts` (function/edge entrypoint usando
     `create<Nome>Module`)
   - `src/modules/<nome>/deploy.script`
   - `src/modules/<nome>/task.ts`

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

7. Deploy script:
   - Similar ao `products/deploy.script`: lint/check, localizar migrations
     (executar a mais recente) e `supabase functions deploy <nome>`.

# Checagem

- Garanta que barrels (`index.ts`) existam em cada pasta.
- Validate `deno check` nos arquivos principais.
- Confirme que imports utilizam apenas os barrels (`../../core/index.ts`, etc.).
- Assegure que `deno task <nome>` levanta a API local e
  `deno task <nome> --deploy` roda o script de deploy.
