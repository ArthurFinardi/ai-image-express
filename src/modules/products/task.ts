import { createProductModule } from "./presenter/index.ts";
import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";

const shouldDeploy = Deno.args.includes("--deploy");

if (shouldDeploy) {
  await runDeploy();
  Deno.exit(0);
}

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createProductModule(provider);
api.use("*", createLoggerMiddleware());

if (import.meta.main) {
  console.log("[products] listening on http://localhost:8000");
  Deno.serve(api.fetch);
}

async function runDeploy() {
  const command = new Deno.Command("bash", {
    args: ["src/modules/products/deploy.script"],
    stdout: "inherit",
    stderr: "inherit",
  });
  const { code } = await command.spawn().status;
  if (code !== 0) {
    throw new Error(`Deploy script exited with code ${code}`);
  }
}
