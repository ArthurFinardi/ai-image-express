import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createOrderItemModule } from "./presenter/index.ts";
import { Hono } from "../../deps.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createOrderItemModule(provider);
api.use("*", createLoggerMiddleware());

const app = new Hono();
app.route("/", api);

const handleRequest = (request: Request) => {
  const url = new URL(request.url);
  if (
    url.pathname === "/order_item" ||
    url.pathname.startsWith("/order_item/")
  ) {
    const rewritten = new URL(request.url);
    rewritten.pathname = url.pathname.replace(/^\/order_item/, "") || "/";
    const forward = new Request(rewritten, request);
    return app.fetch(forward);
  }
  return app.fetch(request);
};

if (import.meta.main) {
  Deno.serve(handleRequest);
}

export { createOrderItemModule } from "./presenter/index.ts";
export { app as orderItemApp, handleRequest as orderItemFetch };
