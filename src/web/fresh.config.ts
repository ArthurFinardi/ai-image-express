import { defineConfig } from "$fresh/server.ts";

/**
 * Configuração do Fresh:
 * - `build.outDir` guarda o bundle no diretório versionado.
 * - `staticDir` aponta para os assets gerados (Tailwind).
 */
export default defineConfig({
  build: {
    outDir: "./src/web/build",
  },
  staticDir: "./build/static",
});
