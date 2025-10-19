import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createSystemLogModule } from "./presenter/index.ts";
import { Hono } from "../../deps.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createSystemLogModule(provider);
api.use(
  "*",
  createLoggerMiddleware({
    forceConsole: true,
  }),
);

const app = new Hono();
app.route("/", api);

const handleRequest = (request: Request) => {
  const url = new URL(request.url);
  if (
    url.pathname === "/system_log" || url.pathname.startsWith("/system_log/")
  ) {
    const rewritten = new URL(request.url);
    rewritten.pathname = url.pathname.replace(/^\/system_log/, "") || "/";
    const forward = new Request(rewritten, request);
    return app.fetch(forward);
  }
  return app.fetch(request);
};

if (import.meta.main) {
  Deno.serve(handleRequest);
}

export { createSystemLogModule } from "./presenter/index.ts";
export { app as systemLogApp, handleRequest as systemLogFetch };
