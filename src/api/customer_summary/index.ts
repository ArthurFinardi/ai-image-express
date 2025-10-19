import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createCustomerSummaryModule } from "./presenter/index.ts";
import { Hono } from "../../deps.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createCustomerSummaryModule(provider);
api.use("*", createLoggerMiddleware());

const app = new Hono();
app.route("/", api);

const handleRequest = (request: Request) => {
  const url = new URL(request.url);
  if (
    url.pathname === "/customer_summary" ||
    url.pathname.startsWith("/customer_summary/")
  ) {
    const rewritten = new URL(request.url);
    rewritten.pathname = url.pathname.replace(/^\/customer_summary/, "") || "/";
    const forward = new Request(rewritten, request);
    return app.fetch(forward);
  }
  return app.fetch(request);
};

if (import.meta.main) {
  Deno.serve(handleRequest);
}

export { createCustomerSummaryModule } from "./presenter/index.ts";
export { app as customerSummaryApp, handleRequest as customerSummaryFetch };
