# Image Express

Plataforma em Deno para expor modulos independentes (ex.: `products`) integrados
com Supabase. Inclui arquitetura em camadas (`core`, `modules`), documentação
OpenAPI/Swagger e pipeline de deploy automatizado.

## Requisitos

- Deno 2.5.4+
- Supabase CLI (`supabase`)

## Variaveis de ambiente

Configure um arquivo `.env` na raiz com pelo menos:

```bash
SUPABASE_URL="https://<project>.supabase.co"
SUPABASE_ANON_KEY="public-anon-key"
SUPABASE_SERVICE_ROLE_KEY="service-role-key"
SUPABASE_PROJECT_ID="<project-ref>"
SUPABASE_DB_PASSWORD="<db-password>"
```

## Desenvolvimento

1. Instale dependencias e gere o lockfile:
   ```bash
   deno cache src/deps.ts
   ```
2. Inicie um modulo (ex.: `products`):
   ```bash
   deno task products
   ```
   A aplicação inicia em `http://localhost:8080` (porta configuravel via `PORT`).

3. Documentacao:
   - JSON: `/openapi.json`
   - Swagger UI: `/swagger`
   - Scalar UI: `/scalar`

## Deploy manual

Execute:
```bash
deno task products --deploy
```
O script:
- Formata, faz lint e type-check do modulo.
- Aplica migrations (`supabase db push`) com tolerancia para historico ja aplicado.
- Faz deploy da function Supabase (`supabase functions deploy products`).

## CI/CD

Workflow automatizado (`.github/workflows/products-deploy.yml`) roda em push para
`main` quando houver mudanças em `src/modules/products/**`. Etapas principais:

1. Checkout + setup Deno 2.5.4.
2. Instala Supabase CLI e cacheia dependencias Deno.
3. Recria `.env` com secrets configurados no GitHub Actions.
4. Executa `deno task products --deploy`.

Defina os secrets:
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_PROJECT_ID`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_PASSWORD`

## Estrutura

```
src/
 ├─ core/             # shared (helpers, infra, logger, openapi)
 └─ modules/
     └─ products/     # modulo exemplo (data, domain, presenter)
docs/
 └─ prompts/          # instruções agent-friendly
.github/
 └─ workflows/        # CI/CD
```

## Contribuição

- Execute `deno fmt` e `deno lint` antes de enviar alterações.
- Atualize documentação (`docs/prompts`, `README`) quando introduzir novos modulos ou pipelines.
