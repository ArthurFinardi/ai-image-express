# Plano de Refatoração — Fresh Web Architecture

Este plano alinha o módulo `web` à arquitetura proposta em
`docs/fresh_architecture.md` sem alterar funcionalidades. A execução é faseada
para reduzir risco e permitir validação incremental.

## Objetivos

- Rotas finas (em `routes/`) que apenas orquestram SSR e compõem Page/VM.
- Features coesas por domínio (`features/<feature>/{domain,data,view}`) com
  loaders `load<Feature>Feature()`.
- Islands sem barrels e importadas pelo caminho real do arquivo para correta
  hidratação do Fresh.
- Conteúdos estáticos/JSON importados via módulos (`with { type: "json" }`), sem
  `Deno.readFile` em runtime web.
- Build/Deploy estáveis (Fresh + Tailwind + Deno Deploy) sem mudanças
  funcionais.

---

## Fase 1 — Higiene de Islands e Footer Duplicado

Escopo:

- Remover barrels de islands que violam a regra “não criar barrels para
  islands”.
- Remover o island duplicado de Footer e manter apenas a versão SSR em
  `shared/components`.
- Atualizar `fresh.gen.ts` para não referenciar arquivos removidos.

Mudanças:

- Deletar arquivos:
  - `src/web/islands/auth/index.ts`
  - `src/web/islands/navbar/index.ts`
  - `src/web/islands/footer/index.ts`
  - `src/web/islands/footer/MarketingFooter.tsx`
- Atualizar `src/web/fresh.gen.ts` removendo imports e entradas de islands para
  os arquivos acima.
- Conferir que as pages já usam `src/web/shared/components/MarketingFooter.tsx`
  (mantido).

Validação:

- Rodar build do Fresh (dev/build) para regenerar o manifesto (no CI/ambiente
  local), ou manter `fresh.gen.ts` consistente manualmente.
- Inspecionar `/`, `/chat`, `/site`, `/login`, `/home` para garantir
  renderização; o Footer deve continuar vindo de `shared/components`.

---

## Fase 2 — Reestruturar Feature `site/` para Domain/Data/View + Loader

Escopo:

- Adequar a feature pública `site/` ao padrão `domain/` (opcional mínimo),
  `data/`, `view/` e loader `loadSiteFeature()`.

Mudanças propostas:

- `view/`:
  - Renomear `features/site/models/site.models.ts` →
    `features/site/view/site.model.ts`.
  - Atualizar `features/site/view/site.viewmodel.ts` para compor um
    `SiteViewModel` serializável sem hooks de cliente.
  - Criar `features/site/view/site.page.tsx` (SSR) a partir de
    `view/site.view.tsx`, recebendo `vm` por props e evitando hooks de cliente.
  - Manter `features/site/view/components/*` como componentes SSR
    presentacionais.
- `data/`:
  - Mover `features/site/services/site.services.ts` para
    `features/site/data/site.repository.ts` (mock/adapter), opcionalmente
    extrair conteúdo para `src/web/static/site/site.json` e importar com
    `with { type: "json" }`.
- `domain/` (opcional, mínimo necessário):
  - `features/site/domain/site.service.ts` caso haja lógica além de carregar
    conteúdo estático.
- `index.ts`:
  - Criar `features/site/index.ts` com `loadSiteFeature()` compondo repo →
    (service) → vm e exportando `{ SitePage, vm }`.
- Rota:
  - `routes/site.tsx` passa a usar `loadSiteFeature()` e renderizar
    `<SitePage {...vm} />`.

Validação:

- `/site` renderiza igual, `LoginModal` continua funcionando, sem hooks de
  cliente em SSR.

---

## Fase 3 — Extrair Ações de Produtos de `/home` para Rotas API

Escopo:

- Mover mutações/listagens de produtos de `routes/home.tsx` (POST/GET seções)
  para endpoints `routes/api/admin/products/*` reusando
  `ProductsService`/`Repository`.

Novos endpoints:

- `GET /api/admin/products` — lista (filtros: `q`, `page`, `pageSize`).
- `GET /api/admin/products/[id]` — detalhe por id.
- `POST /api/admin/products` — criar produto.
- `PATCH /api/admin/products/[id]` — atualizar parcial.
- `PATCH /api/admin/products/[id]/toggle` — alternar `active`.

Ajustes nas islands:

- `islands/products/ProductsTablePanel.client.tsx` e
  `ProductDetailsPanel.client.tsx`:
  - Trocar actions do `FormCreate` e fetches para os novos endpoints.
  - Usar `encode="json"` e o método HTTP correto.
  - Continuar disparando `products:created`/`products:updated` para sincronizar
    tabela.

Compatibilidade:

- Manter temporariamente os handlers atuais em `routes/home.tsx` para zero
  regressão, até validarmos os novos endpoints.

Validação:

- CRUD/Toggle de produtos funcionando via endpoints; UI de
  `/home?section=products` inalterada visualmente.

---

## Fase 4 — Dashboard como Feature Independente (DDD)

Escopo:

- Transformar o Dashboard em uma feature própria em
  `src/web/features/dashboard/` seguindo DDD (domain/data/presenter) e rotas
  finas.
- Extrair toda a lógica da rota `src/web/routes/api/admin/dashboard.ts` para
  serviços/repos da feature.
- Manter o consumo via `/home?section=dashboard` sem alterar comportamento da
  UI.

Estrutura proposta:

- `src/web/features/dashboard/domain/`
  - `entities/dashboard.entity.ts` — tipos de domínio (Orders, Products,
    Customers, Service, AI KPIs).
  - `services/admin.dashboard.service.ts` — interface do serviço (método
    `getOverview(params)` com período, etc.).
  - `services/admin.dashboard.service.impl.ts` — implementação que orquestra
    múltiplas fontes (Edge Functions + REST Supabase) usando
    `core/infra/api/config.ts`.
  - (opcional) `repository/dashboard.repository.ts` — interfaces de acesso a
    dados por agregado (orders, products, customers, chat/ai), se quisermos
    granularidade.
- `src/web/features/dashboard/data/`
  - `repository/admin.dashboard.repository.ts` — implementações de consultas
    HTTP (Edge Functions, PostgREST) consumindo `resolveFunctionsAuth` e
    `resolveSupabaseRest`.
- `src/web/features/dashboard/presenter/`
  - `model/dashboard.model.ts` — modelo serializável para a UI.
  - `viewmodel/dashboard.viewmodel.ts` — mapeia o domínio → modelo.
  - `components/` — componentes SSR presentacionais para cards/tiles (mantendo a
    island atual para interações se necessário).
  - `page/dashboard.page.tsx` (opcional) — caso queiramos uma página
    `/dashboard` dedicada no futuro.
- `src/web/features/dashboard/index.ts`
  - `loadDashboardFeature()` — compõe repo → service → viewmodel; exporta
    `{ vm, (DashboardPage|components) }`.

Mudanças nas Rotas:

- `src/web/routes/api/admin/dashboard.ts` passa a apenas delegar:
  - Importa o serviço `AdminDashboardService` e chama `getOverview(params)`.
  - Remove leitura direta de `Deno.env`; usa helpers de config do core.

Integração com `/home`:

- Substituir dependência direta da rota por `loadDashboardFeature()` no GET de
  `/home` quando `section=dashboard` (ou manter island atual consumindo
  `/api/admin/dashboard` e usar somente o service na rota API).

Validação:

- `/home?section=dashboard` deve exibir os mesmos dados.
- `GET /api/admin/dashboard` retorna o mesmo payload, porém delegado ao service.

Riscos e Mitigações:

- Variações de schema/colunas nas tabelas (fallback já previsto no código
  atual). Manter fallback na implementação do repo.
- Performance de agregações: manter limites e ordenações atuais; se necessário,
  paginar/limitar listas top-N.

---

## Fase 5 — Opcional: Afinar `/login` movendo POSTs para `/api/auth/*`

Escopo:

- Criar `routes/api/auth/*` para: `check-email`, `sign-in`, `sign-up`,
  `verify-otp`, `set-session`.
- Atualizar `LoginModal.client.tsx` para usar os novos endpoints.
- Manter fallback em `/login` até consolidar.

Validação:

- Fluxo de autenticação (modal e callback) permanece idêntico.

---

## Fase 6 — Navegação Cliente no /home (SPA leve)

Escopo:

- Evitar full refresh ao trocar de seção em `/home` (dashboard, products, users,
  etc.).
- Implementar um shell cliente para trocar a seção via `pushState` + eventos,
  consumindo endpoints JSON existentes.

Abordagem:

- Criar `HomeShell.client.tsx` (island) para orquestrar cabeçalho e conteúdo.
- Interceptar cliques do Sidebar: `preventDefault` + `history.pushState` +
  `dispatchEvent('home:section', { detail: section })`.
- O Shell escuta `popstate`/`home:section` e troca o painel; cada painel consome
  seus endpoints (`/api/admin/dashboard`, `/api/admin/products`, etc.).
- Sidebar mantém persistência de `collapsed` via localStorage (já existe).

Mudanças por arquivo (previstas):

- `src/web/islands/layout/Sidebar.client.tsx` — aceitar
  `onNavigate?: (href: string) => void` e usá-la quando presente.
- `src/web/features/home/presenter/page/home.page.tsx` — trocar contêiner para
  `HomeShell.client.tsx` e passar seção inicial.
- `src/web/features/home/presenter/components/*` — garantir que recebam dados
  via props ou busquem via endpoints.

Validação:

- Troca de seção no cliente sem refresh; URL atualizada; reload mantém seção.

---

## Fase 7 — Finalização e Documentação

- Rodar build Fresh + Tailwind; verificar `fresh.gen.ts` e assets em `static`.
- Atualizar um README/AGENTS com as decisões e rotas de API criadas.
- Checklist de regressão: `/`, `/chat`, `/site`, `/login`, `/home` (RBAC),
  `/terms-of-use`, `/privacy-policy`, fluxo de sessão (`/session`, `/logout`),
  islands principais hidratando.

---

## Mapa de Mudanças por Arquivo (alto nível)

Fase 1:

- Deletar: `src/web/islands/auth/index.ts`, `src/web/islands/navbar/index.ts`,
  `src/web/islands/footer/index.ts`,
  `src/web/islands/footer/MarketingFooter.tsx`.
- Editar: `src/web/fresh.gen.ts` (remover imports/entradas para os arquivos
  acima).

Fase 2 (proposta):

- Renomear: `features/site/models/site.models.ts` →
  `features/site/view/site.model.ts`.
- Mover: `features/site/services/site.services.ts` →
  `features/site/data/site.repository.ts`.
- Criar: `features/site/view/site.page.tsx`, `features/site/index.ts` e opcional
  `features/site/domain/site.service.ts`.
- Editar: `features/site/view/site.viewmodel.ts`, `routes/site.tsx`.

Fase 3 (proposta):

- Criar: `routes/api/admin/products.ts`, `routes/api/admin/products/[id].ts`,
  `routes/api/admin/products/[id]/toggle.ts`.
- Editar islands de produtos para usar os novos endpoints.
- Manter temporariamente handlers em `routes/home.tsx`.

Fase 4 (nova):

- Criar:
  - `src/web/features/dashboard/domain/entities/dashboard.entity.ts`
  - `src/web/features/dashboard/domain/services/admin.dashboard.service.ts`
  - `src/web/features/dashboard/domain/services/admin.dashboard.service.impl.ts`
  - `src/web/features/dashboard/data/repository/admin.dashboard.repository.ts`
  - `src/web/features/dashboard/presenter/model/dashboard.model.ts`
  - `src/web/features/dashboard/presenter/viewmodel/dashboard.viewmodel.ts`
  - `src/web/features/dashboard/presenter/components/*`
  - `src/web/features/dashboard/index.ts`
- Editar:
  - `src/web/routes/api/admin/dashboard.ts` (delegar para service)
  - (opcional) `src/web/routes/home.tsx` para usar `loadDashboardFeature()`

Fase 5 (opcional):

- Criar: `routes/api/auth/*` (ações do login).
- Editar: `islands/auth/LoginModal.client.tsx` para novos endpoints.

---

## Riscos e Mitigações

- Manifesto do Fresh (`fresh.gen.ts`) referenciando arquivos removidos:
  atualizado na Fase 1 e/ou regenerado no build.
- Mudanças de endpoint (Fase 3/4): manter compatibilidade por período de
  transição; validar no `/home` e no fluxo do login.
- SSR sem hooks em pages: garantir que `site.page.tsx` receba props
  serializáveis do VM.
