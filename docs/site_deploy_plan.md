Para levar o site ao Cloudflare (Pages ou Workers) você precisa organizar três
frentes: build do projeto, configuração do ambiente Cloudflare e pipeline de
deploy. Sugestão de caminho:

1. Preparar o build

Garantir que deno task tailwind gere /src/web/build/static/shared/tailwind.css e
que os assets estejam em src/web/static/** (logo, ícones, tokens). Criar um
comando de build Fresh, por exemplo deno task web:build executando deno task
tailwind e deno run -A --unstable src/web/dev.ts --build (ou fresh build se
estiver com o CLI oficial). Conferir se os assets finais ficam em src/web/build/
e se o manifesto fresh.gen.ts está atualizado.

2. Configurar o projeto Cloudflare Para Cloudflare Pages: npm install -g
   wrangler (ou usar o binário oficial). Criar wrangler.toml com: name =
   "image-express-web" compatibility_date = "2024-07-01" No painel, criar um
   projeto Pages e conectar ao repositório. Build command: deno task tailwind &&
   deno run -A --unstable src/web/dev.ts --build. Pasta de saída: src/web/build.
   Habilitar flag “Use Deno for Pages Functions” (se estiver utilizando
   rotas/functions). Para Cloudflare Workers + Assets: Usar wrangler init.
   Ajustar wrangler.toml para rodar o servidor Fresh via deno compile ou deno
   run com script de entrada (ex.: src/web/dev.ts em modo server). Subir os
   arquivos estáticos (wrangler pages deploy src/web/build ou configurar bucket
   R2).

3. Pipelines e variáveis Definir variáveis de ambiente e secrets (API keys, URLs
   etc.) pelo painel do Cloudflare ou via wrangler secret put. Se houver
   backend/API, expor os endpoints esperados na config (CORS, env). Configurar
   cache (CDN) e headers em wrangler.toml ou no painel. 4. Testar antes de subir

deno task web -- --run → conferir localmente. wrangler pages dev src/web/build
(ou wrangler dev) para testar com emulação Cloudflare. 5. Deploy final

wrangler pages deploy src/web/build (Pages) ou wrangler deploy (Workers)
apontando para o entrypoint. Verificar logs e monitorar: wrangler tail.
Checklist

deno task tailwind gera CSS fresh build ou script equivalente produz
src/web/build wrangler.toml configurado (Pages ou Workers) Variáveis/secrets em
Cloudflare Pipeline CI/CD (GitHub Actions ou Cloudflare auto-build) Testes
locais (wrangler dev) Deploy (wrangler pages deploy ou wrangler deploy) Em
produção, conferir tema, assets e rotas com ?theme=dark ou toggle Seguindo esses
passos, o site Fresh rodará em Cloudflare com builds determinísticos e assets
servidos via CDN.
