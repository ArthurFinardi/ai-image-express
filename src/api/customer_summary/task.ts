import { createCustomerSummaryModule } from "./presenter/index.ts";
import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../core/infra/index.ts";
import { createLoggerMiddleware } from "../../core/logger/index.ts";

const args = new Set(Deno.args);

if (args.has("--deploy")) {
  await runAutomation("--deploy");
  Deno.exit(0);
}

if (args.has("--migrations")) {
  await runAutomation("--migrations");
  Deno.exit(0);
}

const provider = new SupabaseClientFactory(loadSupabaseConfigFromEnv());
const { api } = createCustomerSummaryModule(provider);
api.use("*", createLoggerMiddleware());

const DEFAULT_PORT = 8085;

if (import.meta.main) {
  const desiredPort = Number(Deno.env.get("PORT") ?? String(DEFAULT_PORT));
  startServer(desiredPort);
}

function startServer(port: number) {
  try {
    const server = Deno.serve({ hostname: "0.0.0.0", port }, api.fetch);
    const actualPort = (server.addr as Deno.NetAddr).port;
    console.log(
      `[customer_summary] listening on http://localhost:${actualPort}`,
    );
    return server;
  } catch (error) {
    if (error instanceof Deno.errors.AddrInUse && port === DEFAULT_PORT) {
      console.warn(
        `[customer_summary] port ${port} in use, attempting to free it`,
      );
      killProcessOnPort(port);
      const server = Deno.serve({ hostname: "0.0.0.0", port }, api.fetch);
      const actualPort = (server.addr as Deno.NetAddr).port;
      console.log(
        `[customer_summary] listening on http://localhost:${actualPort}`,
      );
      return server;
    }
    if (error instanceof Deno.errors.AddrInUse) {
      console.warn(
        `[customer_summary] port ${port} in use, selecting random port`,
      );
      const server = Deno.serve({ hostname: "0.0.0.0", port: 0 }, api.fetch);
      const actualPort = (server.addr as Deno.NetAddr).port;
      console.log(
        `[customer_summary] listening on http://localhost:${actualPort}`,
      );
      return server;
    }
    throw error;
  }
}

function killProcessOnPort(port: number) {
  try {
    const command = new Deno.Command("lsof", {
      args: ["-t", `-i:${port}`],
    });
    const output = command.outputSync();
    const pids = new TextDecoder().decode(output.stdout)
      .split("\n")
      .map((pid) => pid.trim())
      .filter(Boolean);
    for (const pid of pids) {
      console.warn(
        `[customer_summary] killing process ${pid} on port ${port}`,
      );
      new Deno.Command("kill", { args: [pid] }).outputSync();
    }
  } catch (error) {
    console.warn(
      `[customer_summary] unable to check/kill port ${port}:`,
      error,
    );
  }
}

async function runAutomation(flag: "--deploy" | "--migrations") {
  const command = new Deno.Command("bash", {
    args: ["./deploy.script", "customer_summary", flag],
    stdout: "inherit",
    stderr: "inherit",
  });
  const { code } = await command.spawn().status;
  if (code !== 0) {
    throw new Error(`Deploy script exited with code ${code}`);
  }
}
