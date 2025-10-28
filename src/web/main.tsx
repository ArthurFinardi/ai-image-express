import type { ComponentChildren } from "./deps.ts";
import { APP_TITLE, DEFAULT_THEME } from "./shared/configs/configs.ts";
import { BASE_BODY_CLASS } from "./shared/styles/styles.ts";
import lightTokens from "./static/tokens/light.json" with {
  type: "json",
};
import darkTokens from "./static/tokens/dark.json" with {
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

const authHashScript = `(() => {
  try {
    const hash = globalThis.location.hash && globalThis.location.hash.startsWith('#')
      ? globalThis.location.hash.slice(1)
      : '';
    if (!hash) return;
    const params = new URLSearchParams(hash);
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    const expires_at = params.get('expires_at');
    if (!access_token || !refresh_token) return;
    fetch('/api/auth/set-session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ access_token, refresh_token, expires_at }),
    }).then(async (res) => {
      if (!res.ok) return;
      // limpa o fragmento da URL
      const clean = globalThis.location.pathname + globalThis.location.search;
      globalThis.history.replaceState(null, '', clean);
      // decide destino pela role 'system'
      try {
        const s = await fetch('/session', { credentials: 'include' });
        const data = await s.json().catch(() => ({}));
        const roles = (data?.user?.roles || []) as string[];
        globalThis.location.replace(roles.includes('system') ? '/home' : '/chat');
      } catch (_) {
        globalThis.location.replace('/chat');
      }
    }).catch(() => {});
  } catch (_) {}
})();`;

interface AppProps {
  children?: ComponentChildren;
}

/**
 * Estrutura HTML básica aplicada a todas as rotas Fresh.
 *
 * Exemplo de uso:
 * ```tsx
 * // routes/_app.tsx
 * export default function RootLayout(props: AppProps) {
 *   return <App {...props} />;
 * }
 * ```
 */
export const App = ({ children }: AppProps) => (
  <html lang="pt-BR" data-theme={DEFAULT_THEME}>
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{APP_TITLE}</title>
      {(() => {
        const ver = (typeof Deno !== "undefined" &&
          (Deno.env.get("DENO_DEPLOYMENT_ID") ??
            Deno.env.get("CF_PAGES_COMMIT_SHA") ??
            Deno.env.get("GITHUB_SHA"))) ||
          Date.now().toString();
        const href = `/shared/tailwind.css?v=${ver}`;
        return (
          <>
            <link rel="stylesheet" href={href} />
            {/* Favicons */}
            <link rel="icon" href={`/favicon.ico?v=${ver}`} sizes="any" />
            <link
              rel="icon"
              type="image/png"
              sizes="32x32"
              href={`/favicon-32x32.png?v=${ver}`}
            />
            <link
              rel="icon"
              type="image/png"
              sizes="16x16"
              href={`/favicon-16x16.png?v=${ver}`}
            />
            <link
              rel="apple-touch-icon"
              sizes="180x180"
              href={`/apple-touch-icon.png?v=${ver}`}
            />
          </>
        );
      })()}
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css"
        crossOrigin="anonymous"
        referrerpolicy="no-referrer"
      />
      <style>{themeCss}</style>
      <script>{themeToggleScript}</script>
      <script>{authHashScript}</script>
    </head>
    <body class={BASE_BODY_CLASS}>
      {children}
    </body>
  </html>
);
