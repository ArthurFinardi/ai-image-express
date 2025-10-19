import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createUserModule } from "./presenter/index.ts";
import { Hono } from "../../deps.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createUserModule(provider);
api.use("*", createLoggerMiddleware());

const app = new Hono();
app.route("/", api);

const handleRequest = (request: Request) => {
  const url = new URL(request.url);
  if (url.pathname === "/user" || url.pathname.startsWith("/user/")) {
    const rewritten = new URL(request.url);
    rewritten.pathname = url.pathname.replace(/^\/user/, "") || "/";
    const forward = new Request(rewritten, request);
    return app.fetch(forward);
  }
  return app.fetch(request);
};

if (import.meta.main) {
  Deno.serve(handleRequest);
}

export { createUserModule } from "./presenter/index.ts";
export { app as userApp, handleRequest as userFetch };
