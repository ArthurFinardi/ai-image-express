# Objetivo

Construir o modulo `order_item` completo (domain, data, presenter, deploy)
usando Supabase e padroes do projeto.

# Passos

1. Confirme backend `supabase` e use `assets/models/order_item.json` como base
   (`orderId`, `productId`, `title`, `quantity`, `unitPriceCents`,
   `totalPriceCents`); adicione flag `active` e timestamps conforme convencao.
2. **Domain**
   - `domain/entities/order_item.ts`: defina `OrderItemSnapshot`, payloads de
     `create/update` e entidade com `create`, `restore`, `update` validando
     quantidade, precos e titulo. Utilize `result`/`createAppError`.
   - `domain/repositories/IOrderItem.repository.ts`: metodos padrao (`findById`,
     `findByName`, `list`, `create`, `update`, `deactivate`).
   - `domain/services/order_item.service.ts`: interface `OrderItemService` e
     implementacao validando `id` e termo de busca antes de delegar ao
     repositorio.
   - Adicione barrels (`entities/index.ts`, `repositories/index.ts`,
     `services/index.ts`, `domain/index.ts`).
3. **Data**
   - `data/model/order_item.model.ts`: mapeia entidade ↔ registro Supabase
     (`order_id`, `product_id`, `unit_price_cents`, etc.) com helpers
     `fromEntity`, `fromRecord`, `fromJson`, `toEntity`, `toJson`.
   - `data/datasource/order_item.datasource.ts`: implementa metodos padrao
     usando `SupabaseClientProvider`, filtrando `active = true` em
     `findByName`/`list` e usando `ilike` em `title`.
   - `data/repositories/order_item.repository.ts`: converte modelos para
     entidades e usa `OrderItem.create/update`; `deactivate` apenas marca
     `active = false`.
   - `data/migrations/order_item.migration_01.sql`: tabela `order_items` com
     campos, indices para `order_id`, `active` e `lower(title)`.
   - Inclua barrels (`model/index.ts`, `datasource/index.ts`,
     `repositories/index.ts`, `data/index.ts`).
4. **Presenter**
   - `order_item.viewmodel.ts`: adapta `OrderItemService` para API.
   - `order_item.openapi.ts`: documento OpenAPI com rotas `/`, `/search`, `/:id`
     e schemas `OrderItem`, `CreateOrderItemRequest`, `UpdateOrderItemRequest`.
   - `order_item.api.ts`: rotas Hono (`GET /`, `GET /search`, `GET /:id`,
     `POST /`, `PUT /:id`, `DELETE /:id`) usando `createOpenApiDocs`.
   - `presenter/index.ts`: cria bindings datasource → repository → service →
     viewmodel → api e exporta `createOrderItemModule`.
5. **Raiz do modulo**
   - `src/modules/order_item/index.ts`: instancia modulo, aplica
     `createLoggerMiddleware`, configura `Hono` e reescreve prefixo
     `/order_item`.
   - `task.ts`: inicia API local (`deno task order_item`) e suporta `--deploy`
     e `--migrations`, delegando o trabalho pesado para
     `./deploy.script order_item <flag>`.
   - `deploy.script` (raiz): executa `deno fmt --check`, `deno lint`,
     `deno check`, prepara dir temporario com migration mais recente e executa
     `supabase db push` + (quando `--deploy`) `supabase functions deploy
     order_item`.
   - Atualize `deno.json` com:
     ```json
     "order_item": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/modules/order_item/task.ts"
     ```
6. **CI/CD**
   - Crie `.github/workflows/order_item-deploy.yml` com gatilhos (`push` em
     `main` filtrando `src/modules/order_item/**` + `workflow_dispatch`).
   - Workflow: checkout, `denoland/setup-deno@v1` (`2.5.4`),
     `supabase/setup-cli@v1`, cache `~/.cache/deno`, criar `.env` com secrets
     (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`), rodar
     `deno task order_item --deploy` com `SUPABASE_ACCESS_TOKEN` e
     `SUPABASE_PROJECT_ID`.

# Validacao

1. `deno fmt src/modules/order_item`
2. `deno lint src/modules/order_item`
3. `deno check src/modules/order_item/index.ts`
4. `deno task order_item` (ver log `[order_item] listening`)
5. `deno task order_item --deploy`
