#!/usr/bin/env -S deno run -A
import { orderTimelineFetch } from "./index.ts";

const args = new Set(Deno.args);

if (args.has("--deploy")) {
  await runAutomation("--deploy");
  Deno.exit(0);
}

if (args.has("--migrations")) {
  await runAutomation("--migrations");
  Deno.exit(0);
}

Deno.serve(orderTimelineFetch);

async function runAutomation(flag: "--deploy" | "--migrations") {
  const command = new Deno.Command("bash", {
    args: ["./deploy.script", "order_timeline", flag],
    stdout: "inherit",
    stderr: "inherit",
  });
  const { code } = await command.spawn().status;
  if (code !== 0) {
    throw new Error(`Deploy script exited with code ${code}`);
  }
}
