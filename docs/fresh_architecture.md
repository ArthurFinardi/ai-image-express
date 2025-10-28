# Fresh Web Architecture — Image Express

Este documento descreve a arquitetura atual do módulo web, suas camadas e
responsabilidades, alinhado ao Fresh (SSR + Islands) e ao Deno Deploy.

## Objetivos de Arquitetura

- SSR por padrão (Fresh), com Islands apenas para interatividade pontual.
- Módulos de domínio coesos (features), com separação clara entre domínio
  (regras), data (adaptações) e presenter (UI SSR).
- Rotas finas (routes/) que apenas orquestram SSR e compõem pages/islands.
- Assets estáticos e conteúdo importável (JSON) sem uso de FS em runtime.
- Build e deploy reproduzíveis via CI/CD (GitHub Actions → Deno Deploy).

---

## Camadas e Pastas

- `src/web/routes/`
  - Páginas e handlers do Fresh. Cada arquivo mapeia para uma URL.
  - Responsabilidade: orquestrar a feature (carregar view model e renderizar
    page). Mantêm-se finas.

- `src/web/features/<feature>/`
  - Módulo coeso por domínio de negócio. Padrão recomendado:
    - `domain/` — regras de negócio e contratos
      - `entities/` — tipos/entidades do domínio (somente tipos/valores)
      - `*.repository.ts` — interfaces de repositório (contratos de acesso a
        dados)
      - `*.service.ts` — casos de uso/lógica de aplicação; dependem de
        repository
    - `data/` — implementações dos repositórios (adapters)
      - Consumem `src/core/infra` (ex.: HTTP) e/ou importam JSON estáticos
      - Não contêm código de UI
    - `presenter/` — UI SSR do domínio
      - `model/` — tipos das props (serializáveis) das views (ex.: `*.model.ts`)
      - `viewmodel/` — mapeia domain/service → props serializáveis
      - `page/` — página SSR da feature (compõe UI e injeta islands quando
        necessário) (ex.: `*.page.tsx`)
      - `components/` — componentes SSR presentacionais do domínio (sem hooks do
        cliente)
    - `index.ts` — fábricas de composição (repo → service → viewmodel) e
      reexports úteis para a rota

- `src/web/islands/`
  - Componentes interativos no cliente, hidratados pelo Fresh. Ex.: Navbar
    responsiva, LoginModal.
  - Regras:
    - Importar apenas `preact`/`preact/hooks` e módulos “client-safe”.
    - Não importar `deps.ts`, `node:*` ou APIs de Deno.
    - Importar a island pelo caminho real do arquivo (sem barrel), para o Fresh
      detectar e hidratar.

- `src/web/static/`
  - Arquivos públicos servidos “as is”: imagens, CSS compilado e JSONs de
    conteúdo.
  - JSONs consumidos pelo web devem ser importados como módulo
    (`with { type: "json" }`).

- `src/web/shared/`
  - Componentes SSR compartilhados do módulo web, estilos fonte (Tailwind) e
    configurações específicas de UI do web. Não conter lógica específica de
    features.

- `src/web/main.ts` e `src/web/main.tsx`
  - `main.ts`: entrypoint do servidor do Fresh (SSR) — usado no Deploy.
  - `main.tsx`: App Shell (HTML base — `<head>`, CSS, scripts de tema, etc.).

- `src/web/dev.ts`
  - Entrada do dev/build: `await dev(import.meta.url, "./main.ts", config)`.

- `src/core/`
  - Utilitários e infraestrutura compartilhados (helpers, http client, configs,
    UI SSR genérica). Nunca código específico de uma feature aqui.

---

## Fluxo de Dados (SSR)

1. A rota chama o loader da feature (ex.: `loadChatFeature()`), que compõe:
   - repository (data) → service (domain) → viewmodel (presenter)
2. A rota recebe `{ Page, vm }` e renderiza `<Page {...vm} />`.
3. A `Page` (SSR) pode injetar islands conforme necessário (ex.: LoginModal).
4. O HTML é servido pelo servidor do Fresh; as islands são hidratadas no cliente
   pelo Fresh.

Não há leitura de arquivos com `Deno.readFile` no runtime web. Conteúdo estático
deve ser importado como JSON ou obtido via fetch no SSR.

---

## Islands e Interatividade

- Exemplo: `islands/auth/LoginModal.client.tsx` — modal de login baseado em
  `<dialog>`.
  - Abre via atributo `data-login-modal-open` (delegação global de cliques) ou
    evento `login-modal:open`.
  - Deve estar presente na árvore da página para ser hidratado e abrir.
- Navbar responsiva (island) dispara `login-modal:open` quando `mode: "modal"`.

Boas práticas:

- Mantenha o escopo de cada island pequeno e focado.
- Props serializáveis (nada de funções/objetos não clonáveis vindos do SSR).

---

## CSS, Tokens e Tema

- Tailwind como utilitário de estilos. Entrada do Tailwind (fonte) no web; CSS
  final minificado em `src/web/static/shared/tailwind.css`.
- App Shell (`main.tsx`) injeta o CSS com cache busting:
  - Query param `?v=` usa `DENO_DEPLOYMENT_ID` (Deploy) com fallbacks.
- Tokens de tema (light/dark) carregados via import JSON e compilados em
  variáveis CSS no App Shell.

---

## Rotas Principais

- `/` e `/chat` — Chat (feature `chat/`)
- `/login` — Login (feature `auth/`)
- `/terms-of-use` e `/privacy-policy` — Terms (feature `terms/`)
- `/site` — Landing page pública (feature `site/`)
- `/home` — Página Home (feature `home/`)

As rotas apenas chamam os loaders das features e rendem as pages SSR com o view
model serializável.

---

## Build e Deploy

### Build

- Tailwind: compilar de `src/web/shared/styles/tailwind.css` para
  `src/web/static/shared/tailwind.css`.
- Fresh build: `deno run -A src/web/dev.ts build` (gera bundles `/_fresh/*`).
- Nunca sobrescrever HTML manualmente com `renderToString` fora do Fresh.

### Deploy — Deno Deploy

- Projeto no Deno Deploy aponta para `src/web/main.ts` (SSR).
- CI executa:
  1. Build Tailwind (gera CSS final em static)
  2. Fresh build (gera bundles das islands)
  3. `deployctl` com `entrypoint: src/web/main.ts` (prod)

Env vars:

- O Deploy injeta `DENO_DEPLOYMENT_ID` (usado no cache busting do CSS).
- Variáveis específicas de web podem ser definidas em “Environment variables” do
  projeto no Deploy.

---

## Regras e Anti‑padrões

- Não usar `_redirects/_headers` (Cloudflare) no Deploy — SSR resolve rotas.
- Não importar `deps.ts` dentro de islands; importem apenas
  `preact`/`preact/hooks`.
- Não usar `Deno.readFile` no runtime web; use import JSON ou fetch.
- Não criar barrels para islands — importem pelo caminho real do arquivo.

---

## Benefícios

- SSR consistente, com islands apenas onde necessário → menor bundle e melhor
  TTFB/SEO.
- Features coesas por domínio, com reuso claro e testabilidade.
- Deploy simples e previsível no Deno Deploy.
