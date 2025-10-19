import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createCustomerModule } from "./presenter/index.ts";
import { Hono } from "../../deps.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createCustomerModule(provider);
api.use("*", createLoggerMiddleware());

const app = new Hono();
app.route("/", api);

const handleRequest = (request: Request) => {
  const url = new URL(request.url);
  if (url.pathname === "/customers" || url.pathname.startsWith("/customers/")) {
    const rewritten = new URL(request.url);
    rewritten.pathname = url.pathname.replace(/^\/customers/, "") || "/";
    const forward = new Request(rewritten, request);
    return app.fetch(forward);
  }
  return app.fetch(request);
};

if (import.meta.main) {
  Deno.serve(handleRequest);
}

export { createCustomerModule } from "./presenter/index.ts";
export { app as customersApp, handleRequest as customersFetch };
