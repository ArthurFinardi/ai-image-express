import type { Manifest } from "$fresh/server.ts";
import config from "./fresh.config.ts";
import * as $0 from "./routes/_app.tsx";
import * as $1 from "./routes/index.tsx";

const manifest = {
  routes: {
    "./routes/_app.tsx": {
      default: $0.default,
      config: $0.config ?? {},
    },
    "./routes/index.tsx": {
      default: $1.default,
      config: $1.config ?? {},
    },
  },
  islands: {},
  baseUrl: import.meta.url,
} satisfies Manifest;

export { config, manifest };
export default manifest;
