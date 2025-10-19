import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createProductSummaryModule } from "./presenter/index.ts";
import { Hono } from "../../deps.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createProductSummaryModule(provider);
api.use("*", createLoggerMiddleware());

const app = new Hono();
app.route("/", api);

const handleRequest = (request: Request) => {
  const url = new URL(request.url);
  if (
    url.pathname === "/product_summary" ||
    url.pathname.startsWith("/product_summary/")
  ) {
    const rewritten = new URL(request.url);
    rewritten.pathname = url.pathname.replace(/^\/product_summary/, "") || "/";
    const forward = new Request(rewritten, request);
    return app.fetch(forward);
  }
  return app.fetch(request);
};

if (import.meta.main) {
  Deno.serve(handleRequest);
}

export { createProductSummaryModule } from "./presenter/index.ts";
export { app as productSummaryApp, handleRequest as productSummaryFetch };
