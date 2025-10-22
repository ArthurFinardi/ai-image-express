import { copy, ensureDir } from "./deps.ts";
// Rotas estáticas serão geradas pelo Fresh build; não renderizamos manualmente.
// (nenhum import de rotas — o Fresh build gera o HTML e hidratação)

const args = new Set(Deno.args);

const BUILD_DIR = "./src/web/build";
const STATIC_SOURCE_DIR = "./src/web/static";
const STATIC_TARGET_DIR = `${BUILD_DIR}/static`;
// (sem _headers/_redirects: deploy via Deno Deploy)
// (sem geração manual de HTML: o Fresh build emite as páginas e islands)

const replicateStaticAssetsToRoot = async () => {
  for await (const entry of Deno.readDir(STATIC_SOURCE_DIR)) {
    const source = `${STATIC_SOURCE_DIR}/${entry.name}`;
    const target = `${BUILD_DIR}/${entry.name}`;
    await copy(source, target, { overwrite: true });
  }
};

const runCommand = async (
  commandArgs: string[],
  env: Record<string, string> = {},
) => {
  const command = new Deno.Command(Deno.execPath(), {
    args: commandArgs,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
    env: { ...Deno.env.toObject(), BROWSERSLIST_IGNORE_OLD_DATA: "1", ...env },
  });
  const child = command.spawn();
  const status = await child.status;
  if (!status.success) {
    Deno.exit(status.code ?? 1);
  }
};

async function runPreflight() {
  console.log("[web] Formatando código (deno fmt)...");
  // Formata o diretório src por completo (inclui .ts/.tsx/.json/.css em src)
  await runCommand(["fmt", "src"]);

  console.log("[web] Executando lint (deno lint)...");
  await runCommand(["lint", "src"]);

  console.log("[web] Type-check dos arquivos da web (deno check)...");
  const files = await collectWebSourceFiles();
  if (files.length === 0) return;
  const chunkSize = 40;
  for (let i = 0; i < files.length; i += chunkSize) {
    const chunk = files.slice(i, i + chunkSize);
    await runCommand(["check", ...chunk]);
  }
}

async function collectWebSourceFiles(): Promise<string[]> {
  const result: string[] = [];
  const base = "src/web" as const;
  const includeExt = new Set([".ts", ".tsx"]);
  const excludeDirs = new Set(["static", "build", "_fresh"]);

  async function walk(dir: string) {
    for await (const entry of Deno.readDir(dir)) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory) {
        if (excludeDirs.has(entry.name)) continue;
        await walk(full);
      } else if (entry.isFile) {
        if (full.endsWith(".d.ts")) continue;
        const ext = full.slice(full.lastIndexOf("."));
        if (includeExt.has(ext)) result.push(full);
      }
    }
  }
  await walk(base);
  return result;
}

const spawnCommand = (
  commandArgs: string[],
  env: Record<string, string> = {},
) =>
  new Deno.Command(Deno.execPath(), {
    args: commandArgs,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
    env: { ...Deno.env.toObject(), BROWSERSLIST_IGNORE_OLD_DATA: "1", ...env },
  }).spawn();

const tailwindBaseArgs = [
  "run",
  "-A",
  "--unstable-detect-cjs",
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
  "--env-file=.env",
  "--env-file=.env.local",
  "--watch=src/web/routes/,src/web/features/,src/web/shared/",
  "src/web/dev.ts",
];

const freshBuildArgs = [
  "run",
  "-A",
  "--env-file=.env",
  "--env-file=.env.local",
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
  // Pré-validação: formatar, lint e type-check antes de subir watchers
  await runPreflight();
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
  // Pré-validação: formatar, lint e type-check antes do build
  await runPreflight();
  console.log("[web] Building Tailwind CSS...");
  await runCommand([...tailwindBaseArgs, "--minify"]);

  console.log("[web] Building Fresh app...");
  await runCommand(freshBuildArgs);

  console.log("[web] Copiando assets estáticos...");
  await ensureDir(STATIC_TARGET_DIR);
  await copy(STATIC_SOURCE_DIR, STATIC_TARGET_DIR, { overwrite: true });

  console.log("[web] Replicando assets na raiz do build...");
  await replicateStaticAssetsToRoot();

  // Não sobrescrever HTMLs: o Fresh build já emite as páginas com islands.

  // As páginas /chat e /login serão emitidas pelo Fresh build em `${BUILD_DIR}`

  // Sem _redirects/_headers: SSR no Deno Deploy resolve rotas e headers.

  console.log("[web] Build finalizado com sucesso.");
  Deno.exit(0);
}

console.error(
  "[web] Comando inválido. Use uma das opções suportadas (ex.: --run).",
);
Deno.exit(1);
