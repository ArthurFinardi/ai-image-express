import { defineConfig } from "$fresh/server.ts";

export default defineConfig({
  build: {
    outDir: "./src/web/build",
  },
  staticDir: "./src/web/build/static",
});
