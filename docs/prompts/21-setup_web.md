# Prompt 21 — Setup Web com Fresh + Tailwind/daisyUI

## Objetivo

Configurar o módulo `src/web` para rodar uma aplicação Fresh com:

- Tailwind CSS + daisyUI servidos via diretório `src/web/build/static`.
- Estrutura modular (App shell, features, serviços).
- Task única (`deno task web -- --run`) que sobe Tailwind em watch e o Fresh dev
  server.

## Passo a Passo

### 1. Preparar dependências e tarefas

1. No `deno.json`, garanta:
   - `"nodeModulesDir": "auto"`.
   - Imports mapeando Tailwind e daisyUI:
     ```json
     "tailwindcss": "npm:tailwindcss@3.4.10",
     "daisyui": "npm:daisyui@4.11.1"
     ```
   - Tasks:
     ```json
     "tailwind": "deno run -A npm:tailwindcss -c tailwind.config.ts -i ./src/web/shared/styles/tailwind.css -o ./src/web/build/static/shared/tailwind.css --minify",
     "tailwind:watch": "deno run -A npm:tailwindcss -c tailwind.config.ts -i ./src/web/shared/styles/tailwind.css -o ./src/web/build/static/shared/tailwind.css --watch",
     "web": "deno run --allow-env --allow-net --allow-read --allow-write --allow-run src/web/task.ts"
     ```

### 2. Configurar Tailwind/daisyUI

1. Criar `tailwind.config.ts` na raiz com:
   ```ts
   import type { Config } from "tailwindcss";
   import daisyui from "daisyui";

   export default {
     content: ["./src/web/**/*.{ts,tsx}"],
     theme: { extend: {} },
     plugins: [daisyui],
     daisyui: { themes: ["light", "dark", "corporate"] },
   } satisfies Config;
   ```
2. Criar `src/web/shared/styles/tailwind.css` contendo:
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
3. Garantir diretório `src/web/build/static/shared/` (use `mkdir -p`).

### 3. Ajustar App shell e estilos compartilhados

1. `src/web/app/App.tsx`: incluir
   `<link rel="stylesheet" href="/shared/tailwind.css" />` no `<head>`, aplicar
   `data-theme` no `<body>` e documentar o componente. Acrescente também o link
   CDN do Font Awesome
   (`https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css`)
   com atributos `integrity`, `crossOrigin` e `referrerPolicy` conforme a versão
   atual.
2. `src/web/shared/configs/configs.ts`: definir `APP_TITLE` e `DEFAULT_THEME`.
3. `src/web/shared/styles/styles.ts`: manter `BASE_BODY_CLASS` como base do
   body.
4. `src/web/shared/components/components.tsx`: componente `PageContainer`
   centralizando conteúdo, com comentários e exemplo de uso.

### 4. Configurar Fresh

1. `src/web/fresh.config.ts`:
   ```ts
   export default defineConfig({
     build: { outDir: "./src/web/build" },
     staticDir: "./build/static",
   });
   ```
   Isso faz o Fresh servir arquivos gerados em `src/web/build/static`.
2. `src/web/app/main.ts` e `src/web/dev.ts`: adicionar comentários e garantir
   que `main.ts` chame `start(manifest, config)`.
3. `src/web/routes/_app.tsx`: importar `App` e renderizar.

### 5. Estruturar feature Home

1. `src/web/features/home/models/home.models.ts`: definir `HomeGreeting`.
2. `src/web/features/home/services/home.services.ts`: mock `loadHomeGreeting`.
3. `src/web/features/home/view/home.viewmodel.ts`: `createHomeViewModel()`
   retornando dados para navbar/formulário (links `/signup` e
   `/forgot-password`).
4. `src/web/features/home/view/home.state.ts`: hook `useHomeState()` memoizando
   o view model.
5. `src/web/features/home/view/home.view.tsx`: renderizar navbar + formulário
   Tailwind/daisyUI com comentários.
6. `src/web/routes/index.tsx`: exportar `HomeView`.

### 6. Task unificada

1. `src/web/task.ts`: implementar fluxo:
   - Build Tailwind (`--minify`).
   - Iniciar watchers Tailwind + Fresh simultaneamente.
   - Encerrar ambos quando um terminar.
   - Documentar uso.
2. `deno task web -- --run` passa a ser o único comando necessário em dev.

### 7. Rotina de desenvolvimento

1. Instale deps (`deno cache`) se necessário; a task cuidará do resto.
2. Rode `deno task web -- --run`.
3. Abra `http://localhost:8001/`.
4. Verifique `http://localhost:8001/shared/tailwind.css` retorna 200.

### 8. Boas práticas e observações

- Mantenha `src/web/build/` no `.gitignore` (artefatos gerados).
- Sempre reinicie o task quando alterar `tailwind.config.ts`.
- Comentários e exemplos nos arquivos explicam intenção de cada camada.
- Para produção, substitua `loadHomeGreeting` por chamadas reais e ajuste
  destinos dos links de formulário.

## Saída Esperada

- Navbar com nome do projeto.
- Card central com inputs de e-mail/senha, botão “Entrar” e links de
  criação/recuperação de conta.
- Tailwind + daisyUI aplicados sem erros 404.
- Comando único `deno task web -- --run` gerencia todo o ciclo de
  desenvolvimento.
