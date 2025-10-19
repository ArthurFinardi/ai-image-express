# Configuracao do CI/CD para o modulo `products`

Este guia explica o que precisa ser configurado no GitHub para que o workflow de
deploy do Supabase rode automaticamente sempre que houver alteracoes no modulo
`src/api/products/`.

## 1. Verificar estrutura do repositorio

1. Confirme que o arquivo `.github/workflows/products-deploy.yml` esta
   versionado na branch `main`.
2. Garanta que o script de deploy central (`deploy.script`) e o `deno.json`
   estejam atualizados na branch `main`.

## 2. Habilitar GitHub Actions no repositorio

1. Acesse o repositorio no GitHub.
2. Clique em **Settings** ➜ **Actions**.
3. Certifique-se de que a opcao **Allow all actions and reusable workflows** ou
   equivalente esteja habilitada (necessario para que o workflow execute).

## 3. Criar os secrets de repositorio

Os seguintes secrets sao utilizados pelo workflow para autenticar no Supabase e
executar o deploy. Crie cada um em **Settings** ➜ **Secrets and variables** ➜
**Actions** ➜ **New repository secret**:

| Secret                                               | Descricao                                                                                             | Como obter                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN`                              | Token pessoal gerado no Supabase CLI (permite `supabase login`).                                      | Rode `supabase login` localmente e copie o token exibido, ou gere em https://supabase.com/dashboard/account/tokens. |
| `SUPABASE_PROJECT_ID`                                | Referencia do projeto Supabase (ex.: `jtszrptnmhkjukwiexla`).                                         | Disponivel no dashboard do Supabase (Settings ➜ General ➜ Project reference).                                       |
| `SUPABASE_DB_PASSWORD` _(opcional, mas recomendado)_ | Senha do banco (Postgres connection password). Necessaria quando `supabase db push` pede credenciais. | Dashboard ➜ Settings ➜ Database ➜ `Database Password`.                                                              |

> **Observacao:** se o projeto exigir outras variaveis (por exemplo,
> `SUPABASE_API_URL`, `SUPABASE_ANON_KEY`), adicione-as como secrets adicionais
> e exporte-as no workflow antes do `deno task`.

## 4. Validar recursos no Supabase

Antes do primeiro deploy via CI:

1. Certifique-se de que o CLI local consegue rodar
   `supabase link --project-ref
   <PROJECT_ID>` com sucesso.
2. Teste `deno task products --deploy` localmente usando os mesmos valores de
   variaveis; isso garante que o script e as migrations estao consistentes.

## 5. Revisar o workflow `products-deploy.yml`

1. O workflow esta configurado para disparar em `push` na branch `main` apenas
   quando ha alteracoes dentro de `src/api/products/**`.
2. Confirme que o job executa as seguintes etapas:
   - `actions/checkout`.
   - `denoland/setup-deno` ou passo equivalente para instalar o Deno.
   - `deno task products --deploy`, exportando os secrets como variaveis de
     ambiente (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_ID`,
     `SUPABASE_DB_PASSWORD`).
3. Caso precise de caching, adicione uma etapa opcional com `actions/cache`
   apontando para o `DENO_DIR`.

## 6. Fluxo de execucao esperado

1. Merge ou push direto na branch `main`:
   - Se o conjunto de arquivos modificados incluir `src/api/products/`, o
     workflow e acionado automaticamente.
   - Caso contrario, nenhuma acao e tomada (deploy nao e executado).
2. Durante o job, o script `deploy.script` usa os secrets para autenticar no
   Supabase e executa:
   - `supabase link` (com o `PROJECT_ID`).
   - `supabase db push` (utilizando migrations do modulo).
   - `supabase functions deploy products`.
3. Ao final, o GitHub registra o status do deploy na aba **Actions**.

## 7. Troubleshooting

- **Erro de autenticacao:** confirme se `SUPABASE_ACCESS_TOKEN` e valido e
  possui permissoes suficientes.
- **Falha em migrations:** verifique se o script tolera migrations ja aplicadas;
  sincronize com `supabase db pull` caso necessario.
- **Workflow nao dispara:** confirme o filtro `paths` e se o merge realmente
  tocou arquivos em `src/api/products/`.

Seguindo este passo a passo, o CI/CD realiza o deploy somente quando ha
alteracoes relevantes no modulo de produtos, mantendo o pipeline alinhado ao
padrao arquitetural do projeto.
