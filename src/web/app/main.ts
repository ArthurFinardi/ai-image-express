import { start } from "$fresh/server.ts";
import { config, manifest } from "../fresh.gen.ts";

await start(manifest, config);
