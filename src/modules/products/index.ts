import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";
import { createProductModule } from "./presenter/index.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createProductModule(provider);
api.use("*", createLoggerMiddleware());

if (import.meta.main) {
  Deno.serve(api.fetch);
}

export { createProductModule } from "./presenter/index.ts";
