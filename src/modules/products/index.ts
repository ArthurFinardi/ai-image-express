import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createProductModule } from "./presenter/index.ts";
import { Hono } from "../../deps.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createProductModule(provider);
api.use("*", createLoggerMiddleware());

const app = new Hono();
app.route("/", api);

if (import.meta.main) {
  Deno.serve((request: Request) => {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/products")) {
      const rewritten = new URL(request.url);
      rewritten.pathname = url.pathname.replace(/^\/products/, "") || "/";
      const forward = new Request(rewritten, request);
      return api.fetch(forward);
    }
    return app.fetch(request);
  });
}

export { createProductModule } from "./presenter/index.ts";
export { app as productsApp };
