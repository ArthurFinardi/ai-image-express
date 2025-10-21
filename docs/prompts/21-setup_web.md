# Prompt 21 — Reconstrução completa do módulo web (Fresh + Tailwind + Deno Deploy)

Use este guia para reerguer o diretório `src/web` exatamente como está na versão
atual do projeto. O objetivo é permitir que qualquer agente, partindo de um
repositório limpo, replique o front‑end, gere os bundles do Fresh (SSR +
Islands) e realize o deploy no Deno Deploy via GitHub Actions.

---

## Visão geral

- Stack: Fresh 1.7.3 + Preact 10.22, TailwindCSS 3.4.10, daisyUI 4.11.1.
- SSR por padrão; interatividade pontual via Islands (Navbar, LoginModal, etc.).
- Features por domínio (domain/data/view), rotas finas em `routes/`.
- Assets e conteúdo estático via `src/web/static/` (JSONs importados como
  módulo).
- Build: Tailwind (CSS) + Fresh build (`/_fresh/*`).
- Deploy: Deno Deploy com `deployctl` (CI/CD).

---

## Pré‑requisitos

1. Deno 2.x (local e no CI) — `denoland/setup-deno@v1` com `deno-version: 2.x`.
2. Diretórios de assets no repositório:
   - `assets/images` → copiados para `src/web/static/images`
   - `assets/tokens` → `light.json` e `dark.json` copiados para
     `src/web/static/tokens`
   - `tailwind.config.ts` na raiz (já presente)
3. Secrets do GitHub (Actions → Secrets):
   - `DENO_DEPLOY_PROJECT` — nome do projeto no Deno Deploy
   - `DENO_DEPLOY_TOKEN` — access token do Deno Deploy

---

## Estrutura final

```
src/web/
  dev.ts                      # dev/build entry do Fresh
  main.ts                     # entry do servidor Fresh (SSR)
  main.tsx                    # App Shell (HTML base)
  fresh.config.ts
  fresh.gen.ts                # gerado pelo Fresh (versionado)

  routes/                     # rotas finas (uma URL por arquivo)
    _app.tsx
    index.tsx                 # chat na raiz
    chat.tsx
    login.tsx
    site.tsx
    terms-of-use.tsx
    privacy-policy.tsx
    home.tsx

  islands/                    # islands (interatividade no cliente)
    auth/LoginModal.client.tsx
    navbar/ResponsiveNavbar.client.tsx
    navbar/ResponsiveNavbar.tsx
    footer/MarketingFooter.tsx

  features/                   # domínios coesos
    chat/ (domain, data, view, index)
    auth/ (domain, data, view, index)
    terms/ (domain, data, view, index)
    site/  (view + components + vm)
    home/  (domain, data, view, index)

  shared/                     # configs/estilos de UI (fonte do Tailwind)
    configs/configs.ts
    styles/styles.ts
    styles/tailwind.css       # entrada do Tailwind (fonte)

  static/                     # artefatos públicos
    images/**                 # copiados de assets/images
    tokens/light.json         # copiados de assets/tokens
    tokens/dark.json          # copiados de assets/tokens
    shared/tailwind.css       # CSS final (output do Tailwind)
```

Notas:

- JSONs de conteúdo são importados como módulo (`with { type: "json" }`) no SSR.
- Não há `Deno.readFile` no runtime web.

---

## Configuração `deno.json`

Use (ou alinhe a) configuração abaixo:

- Imports principais (Fresh, Preact, Tailwind/daisyUI, map de esbuild loader)
- Tasks para desenvolvimento, build e deploy do web

Trechos relevantes:

```
{
  "nodeModulesDir": "auto",
  "compilerOptions": { "jsx": "react-jsx", "jsxImportSource": "preact" },
  "imports": {
    "$fresh/": "https://deno.land/x/fresh@1.7.3/",
    "$std/": "https://deno.land/std@0.224.0/",
    "preact": "https://esm.sh/preact@10.22.0",
    "preact/": "https://esm.sh/preact@10.22.0/",
    "preact-render-to-string": "https://esm.sh/preact-render-to-string@6.5.10?deps=preact@10.22.0",
    "tailwindcss": "npm:tailwindcss@3.4.10",
    "daisyui": "npm:daisyui@4.11.1",
    "https://deno.land/x/esbuild_deno_loader@0.8.3/mod.ts": "jsr:@luca/esbuild-deno-loader@0.11.1",
    "https://deno.land/x/esbuild@v0.19.11/mod.js": "https://deno.land/x/esbuild@v0.21.5/mod.js",
    "fs": "node:fs",
    "path": "node:path",
    "os": "node:os",
    "crypto": "node:crypto",
    "buffer": "node:buffer",
    "perf_hooks": "node:perf_hooks",
    "inspector": "node:inspector",
    "source-map-support": "npm:source-map-support@0.5.21",
    "@preact/signals": "https://esm.sh/@preact/signals@1.2.2",
    "@preact/signals-core": "https://esm.sh/@preact/signals-core@1.5.1"
  },
  "tasks": {
    "web": "deno run --allow-env --allow-net --allow-read --allow-write --allow-run src/web/task.ts",
    "web:build": "deno run --allow-env --allow-net --allow-read --allow-write --allow-run src/web/task.ts --build",
    "web:deploy:build": "deno run -A npm:tailwindcss -c tailwind.config.ts -i ./src/web/shared/styles/tailwind.css -o ./src/web/static/shared/tailwind.css --minify && deno run -A src/web/dev.ts build",
    "tailwind": "deno run -A npm:tailwindcss -c tailwind.config.ts -i ./src/web/shared/styles/tailwind.css -o ./src/web/static/shared/tailwind.css --minify",
    "tailwind:watch": "deno run -A npm:tailwindcss -c tailwind.config.ts -i ./src/web/shared/styles/tailwind.css -o ./src/web/static/shared/tailwind.css --watch"
  },
  "lint": { "rules": { "tags": ["fresh", "recommended"] } },
  "exclude": ["**/_fresh/*"]
}
```

> Observação: `web`/`web:build` são mantidos para uso local/legado. O deploy usa
> `web:deploy:build`.

---

## Tailwind + daisyUI

1. `tailwind.config.ts` na raiz:

```
import type { Config } from "tailwindcss";
import daisyui from "daisyui";

export default {
  content: ["./src/web/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [daisyui],
  daisyui: { themes: ["light", "dark", "corporate"] },
} satisfies Config;
```

2. Entrada do Tailwind em `src/web/shared/styles/tailwind.css`:

```
@tailwind base;
@tailwind components;
@tailwind utilities;
```

3. Output: `src/web/static/shared/tailwind.css` (gerado por
   `tailwind`/`web:deploy:build`).

---

## App Shell e Servidor

- `src/web/main.tsx` (App Shell): define `<head>`, inclui Tailwind com cache
  busting `?v=` usando `DENO_DEPLOYMENT_ID` (fallbacks para
  `CF_PAGES_COMMIT_SHA` e `GITHUB_SHA`). Carrega tokens de tema via import JSON
  e injeta variáveis CSS.

- `src/web/main.ts` (SSR):

```
import { start } from "../deps.ts";
import config from "./fresh.config.ts";
import manifest from "./fresh.gen.ts";
await start(manifest, config);
```

- `src/web/dev.ts`: `await dev(import.meta.url, "./main.ts", config)`.

---

## Padrão de features (domain/data/view)

Para cada domínio em `src/web/features/<feature>/`:

- `domain/` — entidades, repositórios (interfaces), serviços (casos de uso)
- `data/` — implementação dos repositórios (adapters), usando `core/infra` ou
  import JSON
- `view/` — `*.model.ts` (tipos), `*.viewmodel.ts` (mapeia domínio → props),
  `*.page.tsx` (UI SSR) e `components/` SSR
- `index.ts` — loader/fábricas que compõem repo → service → vm e exportam
  `{ Page, vm }`

As rotas importam o loader da feature e rendem a page SSR com o VM.

Exemplos existentes:

- `features/chat/` — Chat na raiz e em `/chat`.
- `features/auth/` — Login em `/login` (LoginModal é island).
- `features/terms/` — Terms/Privacy em `/terms-of-use` e `/privacy-policy`.
- `features/home/` — Home em `/home`.
- `features/site/` — Landing em `/site`.

---

## Islands

- `src/web/islands/auth/LoginModal.client.tsx` — modal de login baseado em
  `<dialog>`, abre com `data-login-modal-open` e/ou evento `login-modal:open`.
- `src/web/islands/navbar/ResponsiveNavbar.client.tsx` — navbar responsiva;
  ações com `mode: "modal"` disparam abertura da modal.

Regras:

- Importar `preact`/`preact/hooks` diretamente (não usar `deps.ts`/`node:*`).
- Importar as islands pelo caminho real do arquivo.
- Props serializáveis.

---

## CI/CD — Deno Deploy

Workflow: `.github/workflows/deploy-deno.yml`

- Passos principais:
  1. Checkout
  2. Setup Deno 2.x
  3. Cache de deps do Deno
  4. `deno task web:deploy:build` (Tailwind + Fresh build)
  5. Deploy com `denoland/deployctl@v1`
     - `project: ${{ secrets.DENO_DEPLOY_PROJECT }}`
     - `entrypoint: src/web/main.ts`
     - `prod: true`
     - `token: ${{ secrets.DENO_DEPLOY_TOKEN }}`

Secrets necessários:

- `DENO_DEPLOY_PROJECT`
- `DENO_DEPLOY_TOKEN`

No Deno Deploy, crie o projeto com o mesmo nome do secret e (opcionalmente)
adicione um domínio customizado.

---

## Execução local

- `deno task tailwind` — compila CSS do Tailwind
- `deno run -A src/web/dev.ts` — servidor dev (SSR + islands)
- `deno task web:deploy:build` — compila Tailwind + bundles do Fresh
  (`/_fresh/*`)

Valide as rotas:

- `/` e `/chat` — Chat; botão “Entrar” abre a modal de login
- `/login` — Login; botão “Abrir modal de acesso” abre a modal
- `/terms-of-use` e `/privacy-policy` — páginas de termos (navbar fixa + links
  corretos)
- `/site` — landing pública (link “Entrar” com modal)
- `/home` — Home SSR

---

## Boas práticas e anti‑padrões

- Evite `_redirects/_headers` (Cloudflare) — no Deno Deploy o SSR atende rotas
  diretamente.
- Evite `Deno.readFile` no runtime web — para conteúdo estático, use import JSON
  (`with { type: "json" }`).
- Islands client‑safe (sem `node:*`/`deps.ts`), importadas pelo caminho real.
- Props serializáveis (sem funções do lado do SSR para islands).

---

## Referência adicional

Para detalhes arquiteturais (camadas, responsabilidades, decisões), consulte
`docs/fresh_architecture.md`.
