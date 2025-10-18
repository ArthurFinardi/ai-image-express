import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createProductModule } from "./presenter/index.ts";

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createProductModule(provider);

if (import.meta.main) {
  Deno.serve(api.fetch);
}

export { createProductModule } from "./presenter/index.ts";
