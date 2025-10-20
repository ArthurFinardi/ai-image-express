import { defineConfig } from "$fresh/server.ts";

export default defineConfig({
  build: {
    outDir: "./src/web/build",
  },
  staticDir: "./build/static",
});
