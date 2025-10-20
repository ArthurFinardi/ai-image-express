import type { ComponentChildren } from "../../deps.ts";
import { APP_TITLE, DEFAULT_THEME } from "../shared/configs/configs.ts";
import { BASE_BODY_CLASS } from "../shared/styles/styles.ts";

interface AppProps {
  children: ComponentChildren;
}

export const App = ({ children }: AppProps) => (
  <html lang="pt-BR">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{APP_TITLE}</title>
      <link rel="stylesheet" href="/shared/tailwind.css" />
    </head>
    <body class={BASE_BODY_CLASS} data-theme={DEFAULT_THEME}>
      {children}
    </body>
  </html>
);
