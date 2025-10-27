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

## Fase 4 — Opcional: Afinar `/login` movendo POSTs para `/api/auth/*`

Escopo:

- Criar `routes/api/auth/*` para: `check-email`, `sign-in`, `sign-up`,
  `verify-otp`, `set-session`.
- Atualizar `LoginModal.client.tsx` para usar os novos endpoints.
- Manter fallback em `/login` até consolidar.

Validação:

- Fluxo de autenticação (modal e callback) permanece idêntico.

---

## Fase 5 — Finalização e Documentação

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

Fase 4 (opcional):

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
