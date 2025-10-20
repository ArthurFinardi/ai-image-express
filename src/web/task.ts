import { copy } from "https://deno.land/std@0.224.0/fs/copy.ts";
import { ensureDir } from "https://deno.land/std@0.224.0/fs/ensure_dir.ts";

const args = new Set(Deno.args);

const BUILD_DIR = "./src/web/build";
const STATIC_SOURCE_DIR = "./src/web/static";
const STATIC_TARGET_DIR = `${BUILD_DIR}/static`;

const runCommand = async (commandArgs: string[]) => {
  const command = new Deno.Command(Deno.execPath(), {
    args: commandArgs,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  const child = command.spawn();
  const status = await child.status;
  if (!status.success) {
    Deno.exit(status.code ?? 1);
  }
};

const spawnCommand = (commandArgs: string[]) =>
  new Deno.Command(Deno.execPath(), {
    args: commandArgs,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  }).spawn();

const tailwindBaseArgs = [
  "run",
  "-A",
  "npm:tailwindcss",
  "-c",
  "tailwind.config.ts",
  "-i",
  "./src/web/shared/styles/tailwind.css",
  "-o",
  "./src/web/static/shared/tailwind.css",
];

const freshDevArgs = [
  "run",
  "-A",
  "--watch=src/web/routes/,src/web/features/,src/web/shared/,src/web/app/",
  "src/web/dev.ts",
];

const freshBuildArgs = [
  "run",
  "-A",
  "src/web/dev.ts",
  "build",
];

/**
 * Atalho principal: `deno task web -- --run`
 * - Faz build do Tailwind uma vez.
 * - Sobe watcher do Tailwind.
 * - Sobe servidor Fresh em modo watch.
 *
 * Encerrar o processo encerra ambos os watchers.
 */
if (args.has("--run")) {
  console.log("[web] Building Tailwind CSS (one-off)...");
  await runCommand([...tailwindBaseArgs, "--minify"]);

  console.log("[web] Starting Tailwind (watch) and Fresh dev server...");
  const tailwindWatcher = spawnCommand([
    ...tailwindBaseArgs,
    "--watch",
    "--minify",
  ]);
  const freshWatcher = spawnCommand(freshDevArgs);

  const [tailwindStatus, freshStatus] = await Promise.all([
    (async () => {
      const status = await tailwindWatcher.status;
      try {
        freshWatcher.kill("SIGTERM");
      } catch (_) {
        // ignore if already closed
      }
      return status;
    })(),
    (async () => {
      const status = await freshWatcher.status;
      try {
        tailwindWatcher.kill("SIGTERM");
      } catch (_) {
        // ignore if already closed
      }
      return status;
    })(),
  ]);

  if (!tailwindStatus.success) {
    Deno.exit(tailwindStatus.code ?? 1);
  }
  if (!freshStatus.success) {
    Deno.exit(freshStatus.code ?? 1);
  }

  Deno.exit(0);
}

if (args.has("--build")) {
  console.log("[web] Building Tailwind CSS...");
  await runCommand([...tailwindBaseArgs, "--minify"]);

  console.log("[web] Building Fresh app...");
  await runCommand(freshBuildArgs);

  console.log("[web] Copiando assets estáticos...");
  await ensureDir(STATIC_TARGET_DIR);
  await copy(STATIC_SOURCE_DIR, STATIC_TARGET_DIR, { overwrite: true });

  console.log("[web] Build finalizado com sucesso.");
  Deno.exit(0);
}

console.error(
  "[web] Comando inválido. Use uma das opções suportadas (ex.: --run).",
);
Deno.exit(1);
