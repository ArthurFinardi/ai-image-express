# Prompt 21 — Reconstrução completa do módulo web (Fresh + Tailwind + Cloudflare Pages)

Use este guia para reerguer o diretório `src/web` exatamente como está na versão
atual do projeto. O objetivo é permitir que qualquer agente partindo de um
repositório limpo replique o front-end, gere o build estático e realize o deploy
via Cloudflare Pages com o workflow já configurado.

---

## Visão geral do que será montado

- Stack: **Fresh 1.6.3 + Preact 10.19.2**, TailwindCSS 3.4.10 com daisyUI
  4.11.1.
- Estrutura modular com App shell, feature pública `site`, serviços e
  componentes dedicados.
- Assets de UI (`images/**`) e tokens de tema (`tokens/**`) servidos via
  diretório `src/web/static`.
- Script único (`deno task web`) que cuida do ambiente de desenvolvimento
  (`-- --run`) e build (`--build`), incluindo:
  - Build Tailwind
  - Build Fresh
  - Geração de `index.html` estático via `preact-render-to-string`
  - Criação de `_redirects` com fallback SPA
  - Replicação dos assets necessários para raiz do diretório de build
- Deploy automatizado via GitHub Actions para Cloudflare Pages (action
  `cloudflare/pages-action@v1`).

---

## Pré‑requisitos

1. **Deno 2.x** (local e no CI). O workflow usa `denoland/setup-deno@v1` com
   `deno-version: 2.x`.
2. Ambiente do repositório com os diretórios:
   - `assets/images` – contém os arquivos de imagem da landing (copiados para
     `src/web/static/images`).
   - `assets/tokens` – contém `light.json` e `dark.json` (copiados para
     `src/web/static/tokens`).
   - `tailwind.config.ts` – arquivo raiz já existente.
   - `wrangler.toml` – com `pages_build_output_dir = "src/web/build"`.
3. Secrets configurados no GitHub para o deploy:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`

---

## Estrutura final desejada

```
src/web/
  app/
    App.tsx
    main.ts
  build/                # artefatos gerados (não versionar)
  dev.ts
  features/
    site/
      models/site.models.ts
      services/site.services.ts
      site.ts
      view/
        components/
          site.banner.tsx
          site.callout.tsx
          site.features.tsx
          site.footer.tsx
          site.hero.tsx
          site.hero.info.tsx
          site.testimonial.tsx
          site.whatsapp.tsx
        site.state.ts
        site.view.tsx
        site.viewmodel.ts
  fresh.config.ts
  fresh.gen.ts          # gerado pelo Fresh, deve ser versionado
  routes/
    _app.tsx
    index.tsx
  shared/
    configs/configs.ts
    styles/styles.ts
    styles/tailwind.css
  static/
    images/**           # copiar de assets/images
    shared/tailwind.css # gerado por Tailwind
    tokens/light.json   # copiar de assets/tokens
    tokens/dark.json    # copiar de assets/tokens
  task.ts
```

---

## Passo a passo completo

### 1. Atualizar `deno.json`

Garanta que o arquivo seja idêntico a:

```json
{
  "nodeModulesDir": "auto",
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "preact"
  },
  "imports": {
    "$fresh/": "https://deno.land/x/fresh@1.6.3/",
    "$std/": "https://deno.land/std@0.224.0/",
    "preact": "https://esm.sh/preact@10.19.2",
    "preact/": "https://esm.sh/preact@10.19.2/",
    "preact-render-to-string": "https://esm.sh/preact-render-to-string@6.3.1?deps=preact@10.19.2",
    "tailwindcss": "npm:tailwindcss@3.4.10",
    "daisyui": "npm:daisyui@4.11.1"
  },
  "tasks": {
    "products": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/products/task.ts",
    "chat_message": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/chat_message/task.ts",
    "customers": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/customers/task.ts",
    "order_item": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/order_item/task.ts",
    "order_request": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/order_request/task.ts",
    "customer_summary": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/customer_summary/task.ts",
    "order_counters": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/order_counters/task.ts",
    "product_summary": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/product_summary/task.ts",
    "agent": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/agent/task.ts",
    "user": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/user/task.ts",
    "system_log": "deno run --allow-env --allow-net --allow-read --allow-run --env-file=.env ./src/api/system_log/task.ts",
    "migrations": "bash ./deploy.script",
    "web": "deno run --allow-env --allow-net --allow-read --allow-write --allow-run src/web/task.ts",
    "web:build": "deno run --allow-env --allow-net --allow-read --allow-write --allow-run src/web/task.ts --build",
    "tailwind": "deno run -A npm:tailwindcss -c tailwind.config.ts -i ./src/web/shared/styles/tailwind.css -o ./src/web/static/shared/tailwind.css --minify",
    "tailwind:watch": "deno run -A npm:tailwindcss -c tailwind.config.ts -i ./src/web/shared/styles/tailwind.css -o ./src/web/static/shared/tailwind.css --watch"
  }
}
```

### 2. Exportar dependências em `src/deps.ts`

Certifique-se de que o arquivo termine com:

```ts
// Dependencies for web (Fresh + Preact)
export { start } from "$fresh/server.ts";
export { default as dev } from "$fresh/dev.ts";
export type { AppProps } from "$fresh/server.ts";
export { type Manifest } from "$fresh/server.ts";
export { h, options } from "preact";
export type { ComponentChildren, JSX } from "preact";
export { useMemo } from "preact/hooks";
```

### 3. Tailwind + daisyUI

1. Garanta que `tailwind.config.ts` (na raiz) seja:
   ```ts
   import type { Config } from "tailwindcss";
   import daisyui from "daisyui";

   export default {
     content: ["./src/web/**/*.{ts,tsx}"],
     theme: {
       extend: {},
     },
     plugins: [daisyui],
     daisyui: {
       themes: ["light", "dark", "corporate"],
     },
   } satisfies Config;
   ```
2. Crie `src/web/shared/styles/tailwind.css`:
   ```css
   @tailwind base;
   @tailwind components;
   @tailwind utilities;

   @layer base {
     :root {
       color-scheme: light;
     }
   }
   ```
3. O output minificado ficará em `src/web/static/shared/tailwind.css`, gerado
   pelos tasks `tailwind` ou `web`.

### 4. Copiar assets necessários

- **Imagens**: `cp -R assets/images src/web/static/`
- **Tokens de tema**: `cp -R assets/tokens src/web/static/`

Isso garante que os arquivos `logo.png`, `restauro.png`, `whatsapp.png`, etc. e
os tokens `light.json` / `dark.json` estejam disponíveis em `src/web/static`.

### 5. Configurações e estilos compartilhados

`src/web/shared/configs/configs.ts`:

```ts
export const APP_TITLE = "Image Express Web";
export const DEFAULT_THEME = "light";
```

`src/web/shared/styles/styles.ts`:

```ts
export const BASE_BODY_CLASS =
  "min-h-screen bg-base-100 text-base-content font-sans";
```

### 6. App shell (`src/web/app/App.tsx`)

```ts
import type { ComponentChildren } from "../../deps.ts";
import { APP_TITLE, DEFAULT_THEME } from "../shared/configs/configs.ts";
import { BASE_BODY_CLASS } from "../shared/styles/styles.ts";
import lightTokens from "../static/tokens/light.json" with {
  type: "json",
};
import darkTokens from "../static/tokens/dark.json" with {
  type: "json",
};

interface ThemeTokens {
  name: string;
  palette: Record<string, string>;
  typography: {
    fontFamily: string;
    headingFamily: string;
    baseSize: string;
    lineHeight: string;
    headingLineHeight: string;
  };
}

const themes = [lightTokens as ThemeTokens, darkTokens as ThemeTokens];

const toKebabCase = (value: string) =>
  value.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();

const themeCss = themes.map((theme) => {
  const paletteVars = Object.entries(theme.palette).map(([key, color]) =>
    `  --color-${toKebabCase(key)}: ${color};`
  ).join("\n");

  const heroSurface = theme.name === "light"
    ? "#FFFFFF"
    : theme.palette.surface ?? "#111827";

  return `
[data-theme='${theme.name}'] {
${paletteVars}
  --font-base: ${theme.typography.fontFamily};
  --font-heading: ${theme.typography.headingFamily};
  --color-hero-surface: ${heroSurface};
}

[data-theme='${theme.name}'] body {
  background-color: var(--color-background);
  color: var(--color-text-primary);
  font-family: var(--font-base);
  line-height: ${theme.typography.lineHeight};
  font-size: ${theme.typography.baseSize};
}

[data-theme='${theme.name}'] h1,
[data-theme='${theme.name}'] h2,
[data-theme='${theme.name}'] h3,
[data-theme='${theme.name}'] h4,
[data-theme='${theme.name}'] h5,
[data-theme='${theme.name}'] h6 {
  font-family: var(--font-heading);
  line-height: ${theme.typography.headingLineHeight};
}

[data-theme='${theme.name}'] .btn-primary {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-primary);
}

[data-theme='${theme.name}'] .btn-outline {
  border-color: var(--color-primary);
  color: var(--color-text-primary);
}

[data-theme='${theme.name}'] .btn-ghost {
  color: var(--color-text-secondary);
}
`.trim();
}).join("\n\n") + `
body {
  transition: background-color 0.3s ease, color 0.3s ease;
}
`;

const themeToggleScript = `(() => {
  const applyIcon = (theme) => {
    document.querySelectorAll('[data-theme-icon]').forEach((el) => {
      el.classList.toggle('fa-sun', theme === 'light');
      el.classList.toggle('fa-moon', theme === 'dark');
    });
  };
  const setTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    applyIcon(theme);
    localStorage.setItem('theme', theme);
  };
  const stored = localStorage.getItem('theme');
  if (stored && stored !== document.documentElement.dataset.theme) {
    setTheme(stored);
  } else {
    applyIcon(document.documentElement.dataset.theme || '${DEFAULT_THEME}');
  }
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-theme-toggle]');
    if (!target) return;
    event.preventDefault();
    const current = document.documentElement.dataset.theme || '${DEFAULT_THEME}';
    const next = current === 'light' ? 'dark' : 'light';
    setTheme(next);
  });
})();`;

interface AppProps {
  children: ComponentChildren;
}

/**
 * Estrutura HTML básica aplicada a todas as rotas Fresh.
 */
export const App = ({ children }: AppProps) => (
  <html lang="pt-BR" data-theme={DEFAULT_THEME}>
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{APP_TITLE}</title>
      <link rel="stylesheet" href="/shared/tailwind.css" />
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css"
        integrity="sha512-VwBEmp6kAMPx/+qvOB0fOkH1ZZ1xd6Q671O5jM90+hCbGyF/F7fs/3Gzdh0dX8GZFODdgNpTiFqouBZfyqabuA=="
        crossOrigin="anonymous"
        referrerpolicy="no-referrer"
      />
      <style
        dangerouslySetInnerHTML={{
          __html: themeCss,
        }}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: themeToggleScript,
        }}
      />
    </head>
    <body class={BASE_BODY_CLASS}>
      {children}
    </body>
  </html>
);
```

### 7. Configuração Fresh e entrypoints

`src/web/fresh.config.ts`:

```ts
import { defineConfig } from "$fresh/server.ts";

export default defineConfig({
  build: {
    outDir: "./build",
  },
  staticDir: "./static",
});
```

`src/web/app/main.ts`:

```ts
import { start } from "../../deps.ts";
import config from "../fresh.config.ts";
import manifest from "../fresh.gen.ts";

/**
 * Ponto de entrada da aplicação web.
 */
await start(manifest, config);
```

`src/web/dev.ts`:

```ts
import { dev } from "../deps.ts";
import config from "./fresh.config.ts";

await dev(import.meta.url, "./app/main.ts", config);
```

### 8. Rotas Fresh

`src/web/routes/_app.tsx`:

```ts
import type { AppProps } from "../../deps.ts";
import { App } from "../app/App.tsx";

export default function RootLayout({ Component }: AppProps) {
  return (
    <App>
      <Component />
    </App>
  );
}
```

`src/web/routes/index.tsx`:

```ts
import { SiteView } from "../features/site/site.ts";

/**
 * Landing page pública acessível em `/`.
 */
export default function IndexRoute() {
  return <SiteView />;
}
```

### 9. Feature `site`

#### 9.1. Barrel

`src/web/features/site/site.ts`:

```ts
export { SiteView } from "./view/site.view.tsx";
```

#### 9.2. Modelos

`src/web/features/site/models/site.models.ts`:

```ts
export interface SiteHero {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryActionLabel: string;
  secondaryActionHref: string;
  highlightCode: string[];
}

export interface SiteFeature {
  id: string;
  title: string;
  description: string;
  image: string;
}

export interface SiteCallout {
  eyebrow: string;
  title: string;
  description: string;
}

export interface SiteTestimonial {
  quote: string;
  author: string;
  role: string;
}

export interface SiteCommunityLink {
  label: string;
  href: string;
}

export interface SiteViewModel {
  hero: SiteHero;
  features: SiteFeature[];
  callout: SiteCallout;
  testimonial: SiteTestimonial;
  communityLinks: SiteCommunityLink[];
  whatsappHero: SiteFeature;
}
```

#### 9.3. Serviços (dados mockados)

`src/web/features/site/services/site.services.ts`:

```ts
import type { SiteViewModel } from "../models/site.models.ts";

/**
 * Dados mockados para o site público.
 * Substitua por integrações reais conforme o produto evoluir.
 */
export const loadSiteViewModel = (): SiteViewModel => ({
  hero: {
    title: "Transforme e reviva histórias em minutos",
    subtitle: "Somos especialistas em recuperar fotos antigas.",
    ctaLabel: "Quero restaurar minhas fotos",
    ctaHref: "/signup",
    secondaryActionLabel: "Atendimento via WhatsApp",
    secondaryActionHref: "https://wa.me/5511999999999",
    highlightCode: [
      "Criar retratos profissionais, animar lembranças e entregar tudo rapidamente pelo WhatsApp",
    ],
  },
  features: [
    {
      id: "restoration",
      title: "Restauração de fotos antigas",
      description:
        "Reparos detalhados, remoção de manchas e reconstrução de cores para resgatar memórias familiares.",
      image: "/images/restauro.png",
    },
    {
      id: "profile",
      title: "Retratos profissionais",
      description:
        "Fotos perfeitas para LinkedIn, currículos e apresentações, produzidas sem estúdio físico.",
      image: "/images/profissional.png",
    },
    {
      id: "animation",
      title: "Animação de fotos",
      description:
        "Dê vida a imagens estáticas com movimentos sutis e emocionantes para compartilhar com quem você ama.",
      image: "/images/animation.png",
    },
  ],
  whatsappHero: {
    id: "whatsapp",
    title: "Fluxo simplificado pelo WhatsApp",
    description:
      "Envio, aprovação e entrega diretamente no aplicativo. Sem logins complicados ou burocracia.",
    image: "/images/whatsapp.png",
  },
  callout: {
    eyebrow: "Por que Image Express?",
    title: "Tecnologia humana para preservar memórias e criar novas histórias.",
    description:
      "Nossa equipe combina inteligência artificial com curadoria manual para garantir resultados incríveis, com privacidade e entrega segura em poucas horas.",
  },
  testimonial: {
    quote:
      "Enviei as fotos antigas da minha família e recebi versões restauradas e animadas no mesmo dia. Atendimento impecável pelo WhatsApp!",
    author: "Mariana Costa",
    role: "Cliente Image Express",
  },
  communityLinks: [
    { label: "Como funciona", href: "/docs" },
    { label: "Planos e preços", href: "/pricing" },
    { label: "Suporte via WhatsApp", href: "https://wa.me/5511999999999" },
    { label: "Termos e privacidade", href: "/legal" },
  ],
});
```

#### 9.4. View model / state

`src/web/features/site/view/site.viewmodel.ts`:

```ts
import { loadSiteViewModel } from "../services/site.services.ts";
import type { SiteViewModel } from "../models/site.models.ts";

/**
 * Carrega os dados do site público.
 * Substitua por lógica mais complexa (cache, API) conforme necessário.
 */
export const createSiteViewModel = (): SiteViewModel => loadSiteViewModel();
```

`src/web/features/site/view/site.state.ts`:

```ts
import { useMemo } from "../../../../deps.ts";
import { createSiteViewModel } from "./site.viewmodel.ts";

/**
 * Hook para consumir o site público com memoização de dados.
 */
export const useSiteState = () => useMemo(() => createSiteViewModel(), []);
```

#### 9.5. Componentes de UI

`src/web/features/site/view/components/site.banner.tsx`:

```ts
/**
 * Aviso destacado exibido no topo da landing page.
 */
export const SiteBanner = () => (
  <div class="w-full bg-warning text-warning-content">
    <div class="mx-auto max-w-7xl px-4 py-2 text-center text-sm font-medium">
      Versão beta disponível em breve!
    </div>
  </div>
);
```

`site.hero.tsx`:

```ts
import { type SiteHero } from "../../models/site.models.ts";

interface SiteHeroSectionProps {
  hero: SiteHero;
}

const gradientStyle = {
  backgroundImage:
    "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
};

const headingStyles = {
  fontFamily: "'Roboto', sans-serif",
  fontWeight: 800,
  fontSize: "60px",
  lineHeight: "1.1",
};

const primaryButtonStyles = {
  boxShadow: "0 18px 40px -15px rgba(15, 23, 42, 0.35)",
};

const secondaryButtonStyles = {
  backgroundColor: "#1D293D",
  color: "#DCFCE7",
  borderColor: "#1D293D",
  boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
};

/**
 * Seção hero com navegação, CTA e vitrine da marca.
 */
export const SiteHeroSection = ({ hero }: SiteHeroSectionProps) => (
  <section
    class="w-full overflow-hidden pt-10 pb-28 lg:pt-14 lg:pb-32"
    style={gradientStyle}
  >
    <div
      class="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 text-base"
      style={{ color: "#333333" }}
    >
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center gap-3">
        </div>
        <nav class="flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
          <a href="/docs" class="btn btn-ghost btn-sm">Docs</a>
          <a href="/showcase" class="btn btn-ghost btn-sm">Showcase</a>
          <a href="/login" class="btn btn-ghost btn-sm">Login</a>
          <a href="#github" class="btn btn-ghost btn-sm" aria-label="Github">
            <i class="fa-brands fa-github text-lg"></i>
            <span class="ml-2 hidden sm:inline">Github</span>
          </a>
          <a href="#discord" class="btn btn-ghost btn-sm" aria-label="Discord">
            <i class="fa-brands fa-discord text-lg"></i>
            <span class="ml-2 hidden sm:inline">Discord</span>
          </a>
          <button
            type="button"
            class="btn btn-ghost btn-sm swap"
            data-theme-toggle
            aria-label="Alternar tema"
          >
            <div class="swap-on flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
              <span class="hidden sm:inline">Tema</span>
            </div>
            <div class="swap-off flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
              <span class="hidden sm:inline">Tema</span>
            </div>
          </button>
        </nav>
      </div>

      <div class="flex w-full flex-col items-start gap-10 lg:flex-row lg:items-center lg:gap-16">
        <div class="flex flex-1 flex-col gap-6 text-left">
          <h1 style={headingStyles}>{hero.title}</h1>
          <div class="flex flex-wrap gap-4 text-sm text-[#4A5565]">
            {hero.highlightCode.map((line) => (
              <span key={line} class="flex items-center gap-2">
                <i class="fa-solid fa-circle-check text-[#05DF72]"></i>
                {line}
              </span>
            ))}
          </div>
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={hero.ctaHref}
              class="btn btn-primary btn-lg"
              style={primaryButtonStyles}
            >
              Iniciar agora
            </a>
            <a
              href={hero.secondaryActionHref}
              class="btn btn-lg"
              style={secondaryButtonStyles}
            >
              {hero.secondaryActionLabel}
            </a>
          </div>
        </div>
        <div class="flex flex-1 items-center justify-center lg:justify-end">
          <div class="flex h-64 w-64 items-center justify-center overflow-hidden rounded-full bg-white/90 shadow-2xl backdrop-blur-sm lg:h-72 lg:w-72">
            <img
              src="/images/logo.png"
              alt="Marca Image Express"
              class="h-full w-full object-contain p-6"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
);
```

`site.hero.info.tsx`:

```ts
interface SiteHeroInfoProps {
  subtitle: string;
}

/**
 * Complemento ao hero com mensagem principal do serviço.
 */
export const SiteHeroInfoSection = ({ subtitle }: SiteHeroInfoProps) => (
  <section
    class="w-full py-16"
    style={{
      backgroundColor: "var(--color-hero-surface)",
      color: "var(--color-text-primary)",
    }}
  >
    <div class="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 text-center">
      <h2
        class="text-[60px] leading-tight"
        style={{
          fontFamily: "'Roboto', sans-serif",
          fontWeight: 800,
          color: "var(--color-text-primary)",
        }}
      >
        {subtitle}
      </h2>
      <p
        class="max-w-2xl text-[20px]"
        style={{
          fontFamily: "'Roboto', sans-serif",
          fontWeight: 500,
          color: "var(--color-text-secondary)",
        }}
      >
        Cuidamos de cada detalhe do processo. Da restauração à entrega, para que
        você tenha resultados profissionais sem sair do WhatsApp.
      </p>
    </div>
  </section>
);
```

`site.whatsapp.tsx`:

```ts
import type { SiteFeature } from "../../models/site.models.ts";

interface SiteWhatsappHeroProps {
  feature: SiteFeature;
}

/**
 * Hero dedicado ao fluxo via WhatsApp.
 */
export const SiteWhatsappHero = ({ feature }: SiteWhatsappHeroProps) => (
  <section
    class="w-full py-20"
    style={{
      backgroundColor: "var(--color-hero-surface)",
      color: "var(--color-text-primary)",
    }}
  >
    <div class="mx-auto flex w-full max-w-6xl flex-col-reverse gap-10 px-6 lg:flex-row lg:items-center">
      <div class="flex flex-1 flex-col gap-6 text-left">
        <div class="flex items-center gap-4">
          <img
            src="/images/icon_yellow.png"
            alt="Ícone atendimento"
            class="h-8 w-8 object-contain lg:h-10 lg:w-10"
          />
          <span
            class="text-sm font-semibold uppercase tracking-widest"
            style={{ color: "var(--color-primary)" }}
          >
            Atendimento ágil
          </span>
        </div>
        <h3
          class="max-w-xl text-[48px] leading-tight"
          style={{
            fontFamily: "'Roboto', sans-serif",
            fontWeight: 800,
            color: "var(--color-text-primary)",
          }}
        >
          {feature.title}
        </h3>
        <p
          class="text-[18px]"
          style={{
            fontFamily: "'Roboto', sans-serif",
            fontWeight: 500,
            color: "var(--color-text-secondary)",
          }}
        >
          {feature.description}
        </p>
        <ul
          class="flex flex-col gap-2 text-[18px]"
          style={{
            fontFamily: "'Roboto', sans-serif",
            fontWeight: 500,
            color: "var(--color-text-secondary)",
          }}
        >
          <li>1. Envie suas fotos pelo WhatsApp</li>
          <li>2. Escolha o serviço desejado</li>
          <li>3. Receba tudo tratado e seguro</li>
        </ul>
      </div>
      <div class="flex flex-1 items-center justify-center">
        <img
          src="/images/whatsapp.png"
          alt="Fluxo via WhatsApp"
          class="h-full max-h-[520px] w-full max-w-xl object-contain"
        />
      </div>
    </div>
  </section>
);
```

`site.features.tsx`:

```ts
import { type SiteFeature } from "../../models/site.models.ts";

interface SiteFeaturesGridProps {
  features: SiteFeature[];
}

/**
 * Grid de features com ícones e descrições.
 */
export const SiteFeaturesGrid = ({ features }: SiteFeaturesGridProps) => (
  <section class="w-full bg-base-100 py-20">
    <div class="mx-auto max-w-5xl px-6">
      <div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <article
            key={feature.id}
            class="card h-full border border-base-300 bg-base-100 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div class="card-body space-y-4 px-4 pb-6 pt-6 text-center">
              <div class="flex w-full justify-center">
                <img
                  src={feature.image}
                  alt={feature.title}
                  class="h-60 w-60 object-contain"
                />
              </div>
              <h3 class="text-xl font-semibold text-base-content">
                {feature.title}
              </h3>
              <p class="text-base text-base-content/80">
                {feature.description}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);
```

`site.callout.tsx`:

```ts
import { type SiteCallout } from "../../models/site.models.ts";

interface SiteCalloutSectionProps {
  callout: SiteCallout;
}

/**
 * Seção destacando diferencial do produto.
 */
export const SiteCalloutSection = ({ callout }: SiteCalloutSectionProps) => (
  <section class="w-full bg-secondary/10 py-20">
    <div class="mx-auto max-w-4xl space-y-4 px-6 text-center">
      <p class="text-sm font-semibold uppercase tracking-wide text-secondary">
        {callout.eyebrow}
      </p>
      <h2 class="text-3xl font-bold text-base-content sm:text-4xl">
        {callout.title}
      </h2>
      <p class="text-lg text-base-content/80">
        {callout.description}
      </p>
    </div>
  </section>
);
```

`site.testimonial.tsx`:

```ts
import { type SiteTestimonial } from "../../models/site.models.ts";

interface SiteTestimonialSectionProps {
  testimonial: SiteTestimonial;
}

/**
 * Depoimento de cliente com destaque tipográfico.
 */
export const SiteTestimonialSection = (
  { testimonial }: SiteTestimonialSectionProps,
) => (
  <section class="w-full bg-base-100 py-20">
    <div class="mx-auto max-w-4xl px-6 text-center">
      <blockquote class="text-2xl font-medium text-base-content/90 sm:text-3xl">
        “{testimonial.quote}”
      </blockquote>
      <div class="mt-6 text-base-content/70">
        <p class="font-semibold">{testimonial.author}</p>
        <p>{testimonial.role}</p>
      </div>
    </div>
  </section>
);
```

`site.footer.tsx`:

```ts
import { type SiteCommunityLink } from "../../models/site.models.ts";

interface SiteFooterProps {
  links: SiteCommunityLink[];
}

/**
 * Rodapé com links úteis e texto de direitos autorais.
 */
export const SiteFooter = ({ links }: SiteFooterProps) => (
  <footer class="w-full border-t border-base-300 bg-base-100 py-10">
    <div class="mx-auto flex max-w-6xl flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm text-base-content/70">
        © {new Date().getFullYear()}{" "}
        Image Express. Todos os direitos reservados.
      </p>
      <nav class="flex flex-wrap gap-4 text-sm">
        {links.map((link) => (
          <a key={link.href} href={link.href} class="link link-hover">
            {link.label}
          </a>
        ))}
      </nav>
    </div>
  </footer>
);
```

#### 9.6. View principal

`src/web/features/site/view/site.view.tsx`:

```ts
import { useSiteState } from "./site.state.ts";
import { SiteBanner } from "./components/site.banner.tsx";
import { SiteHeroSection } from "./components/site.hero.tsx";
import { SiteFeaturesGrid } from "./components/site.features.tsx";
import { SiteCalloutSection } from "./components/site.callout.tsx";
import { SiteTestimonialSection } from "./components/site.testimonial.tsx";
import { SiteFooter } from "./components/site.footer.tsx";
import { SiteHeroInfoSection } from "./components/site.hero.info.tsx";
import { SiteWhatsappHero } from "./components/site.whatsapp.tsx";

/**
 * Landing page pública exibida em `/`.
 */
export const SiteView = () => {
  const { hero, features, callout, testimonial, communityLinks, whatsappHero } =
    useSiteState();

  return (
    <div
      class="min-h-screen"
      style={{
        backgroundColor: "var(--color-background)",
        color: "var(--color-text-primary)",
      }}
    >
      <SiteBanner />
      <div class="flex min-h-screen flex-col">
        <SiteHeroSection hero={hero} />
        <SiteHeroInfoSection subtitle={hero.subtitle} />
        <SiteWhatsappHero feature={whatsappHero} />
        <SiteFeaturesGrid features={features} />
        <SiteCalloutSection callout={callout} />
        <SiteTestimonialSection testimonial={testimonial} />
      </div>
      <SiteFooter links={communityLinks} />
    </div>
  );
};
```

### 10. Script unificado (`src/web/task.ts`)

```ts
import { copy } from "https://deno.land/std@0.224.0/fs/copy.ts";
import { ensureDir } from "https://deno.land/std@0.224.0/fs/ensure_dir.ts";
import { renderToString } from "preact-render-to-string";
import { h, options } from "../deps.ts";
import { App } from "./app/App.tsx";
import { SiteView } from "./features/site/site.ts";

const args = new Set(Deno.args);

const BUILD_DIR = "./src/web/build";
const STATIC_SOURCE_DIR = "./src/web/static";
const STATIC_TARGET_DIR = `${BUILD_DIR}/static`;
const REDIRECTS_FILE = `${BUILD_DIR}/_redirects`;
const ROUTE_FALLBACK_CONTENT = "/*   /index.html   200\n";

const createStaticIndex = () => {
  const preactOptions = options as typeof options & {
    __b?: (vnode: unknown) => void;
  };
  const previousBeforeDiff = preactOptions.__b;
  preactOptions.__b = undefined;
  try {
    const markup = renderToString(
      h(App, null, h(SiteView, null)),
    );
    return `<!DOCTYPE html>${markup}`;
  } finally {
    preactOptions.__b = previousBeforeDiff;
  }
};

const replicateStaticAssetsToRoot = async () => {
  for await (const entry of Deno.readDir(STATIC_SOURCE_DIR)) {
    const source = `${STATIC_SOURCE_DIR}/${entry.name}`;
    const target = `${BUILD_DIR}/${entry.name}`;
    await copy(source, target, { overwrite: true });
  }
};

const runCommand = async (commandArgs: string[]) => {
  const command = new Deno.Command(Deno.execPath(), {
    args: commandArgs,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  const child = command.spawn();
  const status = await child.status;
  if (!status.success) {
    Deno.exit(status.code ?? 1);
  }
};

const spawnCommand = (commandArgs: string[]) =>
  new Deno.Command(Deno.execPath(), {
    args: commandArgs,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  }).spawn();

const tailwindBaseArgs = [
  "run",
  "-A",
  "npm:tailwindcss",
  "-c",
  "tailwind.config.ts",
  "-i",
  "./src/web/shared/styles/tailwind.css",
  "-o",
  "./src/web/static/shared/tailwind.css",
];

const freshDevArgs = [
  "run",
  "-A",
  "--watch=src/web/routes/,src/web/features/,src/web/shared/,src/web/app/",
  "src/web/dev.ts",
];

const freshBuildArgs = [
  "run",
  "-A",
  "src/web/dev.ts",
  "build",
];

/**
 * Atalho principal: `deno task web -- --run`
 * - Faz build do Tailwind uma vez.
 * - Sobe watcher do Tailwind.
 * - Sobe servidor Fresh em modo watch.
 *
 * Encerrar o processo encerra ambos os watchers.
 */
if (args.has("--run")) {
  console.log("[web] Building Tailwind CSS (one-off)...");
  await runCommand([...tailwindBaseArgs, "--minify"]);

  console.log("[web] Starting Tailwind (watch) and Fresh dev server...");
  const tailwindWatcher = spawnCommand([
    ...tailwindBaseArgs,
    "--watch",
    "--minify",
  ]);
  const freshWatcher = spawnCommand(freshDevArgs);

  const [tailwindStatus, freshStatus] = await Promise.all([
    (async () => {
      const status = await tailwindWatcher.status;
      try {
        freshWatcher.kill("SIGTERM");
      } catch (_) {
        // ignore if already closed
      }
      return status;
    })(),
    (async () => {
      const status = await freshWatcher.status;
      try {
        tailwindWatcher.kill("SIGTERM");
      } catch (_) {
        // ignore if already closed
      }
      return status;
    })(),
  ]);

  if (!tailwindStatus.success) {
    Deno.exit(tailwindStatus.code ?? 1);
  }
  if (!freshStatus.success) {
    Deno.exit(freshStatus.code ?? 1);
  }

  Deno.exit(0);
}

if (args.has("--build")) {
  console.log("[web] Building Tailwind CSS...");
  await runCommand([...tailwindBaseArgs, "--minify"]);

  console.log("[web] Building Fresh app...");
  await runCommand(freshBuildArgs);

  console.log("[web] Copiando assets estáticos...");
  await ensureDir(STATIC_TARGET_DIR);
  await copy(STATIC_SOURCE_DIR, STATIC_TARGET_DIR, { overwrite: true });

  console.log("[web] Replicando assets na raiz do build...");
  await replicateStaticAssetsToRoot();

  console.log("[web] Gerando index.html estático...");
  const html = createStaticIndex();
  await Deno.writeTextFile(`${BUILD_DIR}/index.html`, html);

  console.log("[web] Criando fallback de rotas (_redirects)...");
  await Deno.writeTextFile(REDIRECTS_FILE, ROUTE_FALLBACK_CONTENT);

  console.log("[web] Build finalizado com sucesso.");
  Deno.exit(0);
}

console.error(
  "[web] Comando inválido. Use uma das opções suportadas (ex.: --run).",
);
Deno.exit(1);
```

### 11. Manifesto Fresh (`src/web/fresh.gen.ts`)

Esse arquivo é gerado automaticamente ao rodar `deno task web -- --run` ou
`deno task web --build`. Confirme que ele é versionado após o primeiro build.

### 12. Execução local

1. **Instalar deps** (opcional):
   `deno cache src/web/dev.ts src/web/app/main.ts`.
2. **Rodar em modo dev**: `deno task web -- --run`.
3. Abrir `http://localhost:8001/` e validar:
   - Landing completa.
   - Botão de tema alternando luz/escuro.
   - `http://localhost:8001/shared/tailwind.css` retorna 200.
4. Para interromper, encerre o processo (`Ctrl+C`).

### 13. Build estático

1. Executar `deno task web --build`.
2. Verificar `src/web/build/` contém:
   - `index.html` (pré-render do App + SiteView).
   - `_redirects` com `/*   /index.html   200`.
   - `main.js`, `deserializer.js`, `snapshot.json`, `metafile.json`.
   - Pastas `images/`, `tokens/`, `shared/`, `static/`.
3. O fallback `_redirects` garante SPA no Cloudflare Pages.

### 14. Deploy manual com Wrangler

1. `wrangler pages dev src/web/build` — valida fallback localmente.
2. `wrangler pages deploy src/web/build` — efetua deploy manual (opcional).

Arquivo `wrangler.toml` deve ser:

```toml
name = "image-express-web"
compatibility_date = "2024-07-01"
pages_build_output_dir = "src/web/build"
```

### 15. Pipeline GitHub Actions

Workflow `.github/workflows/deploy-pages.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]
    paths:
      - "src/web/**"
      - ".github/workflows/deploy-pages.yml"
  workflow_dispatch:

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Deno
        uses: denoland/setup-deno@v1
        with:
          deno-version: 2.x

      - name: Cache Deno deps
        uses: actions/cache@v4
        with:
          path: ~/.cache/deno
          key: ${{ runner.os }}-deno-${{ hashFiles('deno.lock') }}
          restore-keys: |
            ${{ runner.os }}-deno-

      - name: Build web bundle
        run: deno task web --build

      - name: Assert build dir exists
        run: |
          test -d src/web/build && ls -la src/web/build || {
            echo "❌ Diretório de build src/web/build não encontrado"; exit 1;
          }

      - name: Publish to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: image-express-web
          directory: src/web/build
          branch: main
```

### 16. Checklist final

- [ ] `deno.json` com imports e tasks atualizados.
- [ ] `src/deps.ts` exporta `h` e `options` de Preact.
- [ ] Assets copiados de `assets/images` e `assets/tokens` para
      `src/web/static`.
- [ ] `tailwind.config.ts` configurado e `src/web/shared/styles/tailwind.css`
      criado.
- [ ] App shell (`App.tsx`) com links CSS, Font Awesome e script de tema.
- [ ] Feature `site` criada com todos os componentes, serviços e modelos.
- [ ] Rotas Fresh (`_app.tsx`, `index.tsx`) conectadas.
- [ ] `src/web/task.ts` com build que gera `index.html`, `_redirects` e replica
      assets.
- [ ] `deno task web -- --run` funcionando localmente.
- [ ] `deno task web --build` gera saída esperada.
- [ ] `wrangler pages dev src/web/build` responde com fallback.
- [ ] Workflow GitHub Actions acima presente e secrets configurados.

Com esse roteiro detalhado, um agente consegue reconstruir completamente o
módulo web e chegar ao mesmo estado atual, pronto para deploy automatizado no
Cloudflare Pages.
