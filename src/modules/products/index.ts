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
app.route("/products", api);

if (import.meta.main) {
  Deno.serve(app.fetch);
}

export { createProductModule } from "./presenter/index.ts";
export { app as productsApp };
