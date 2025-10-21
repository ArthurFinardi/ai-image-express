import { copy, ensureDir, h, options, renderToString } from "../deps.ts";
import type { ComponentChildren, JSX } from "../deps.ts";
import { App } from "./app/App.tsx";
import { SiteView } from "./features/site/site.ts";
import TermsOfUseRoute from "./routes/terms-of-use.tsx";
import PrivacyPolicyRoute from "./routes/privacy-policy.tsx";
import ChatRoute from "./routes/chat.tsx";
import LoginRoute from "./routes/login.tsx";

const args = new Set(Deno.args);

const BUILD_DIR = "./src/web/build";
const STATIC_SOURCE_DIR = "./src/web/static";
const STATIC_TARGET_DIR = `${BUILD_DIR}/static`;
const HEADERS_FILE = `${BUILD_DIR}/_headers`;
const REDIRECTS_FILE = `${BUILD_DIR}/_redirects`;

const createStaticIndex = () => {
  const preactOptions = options as typeof options & {
    __b?: (vnode: unknown) => void;
  };
  const previousBeforeDiff = preactOptions.__b;
  preactOptions.__b = undefined;
  try {
    const markup = renderToString(
      h(App, null, h(SiteView, null)),
    );
    return `<!DOCTYPE html>${markup}`;
  } finally {
    preactOptions.__b = previousBeforeDiff;
  }
};

const createStaticPage = async (
  routeComponent: () => JSX.Element | Promise<JSX.Element>,
) => {
  const preactOptions = options as typeof options & {
    __b?: (vnode: unknown) => void;
  };
  const previousBeforeDiff = preactOptions.__b;
  preactOptions.__b = undefined;
  try {
    const vnode: JSX.Element = await routeComponent();
    const markup = renderToString(h(App, null, vnode as ComponentChildren));
    return `<!DOCTYPE html>${markup}`;
  } finally {
    preactOptions.__b = previousBeforeDiff;
  }
};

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

  console.log("[web] Replicando assets na raiz do build...");
  await replicateStaticAssetsToRoot();

  console.log("[web] Gerando index.html estático...");
  const html = createStaticIndex();
  await Deno.writeTextFile(`${BUILD_DIR}/index.html`, html);

  console.log("[web] Gerando páginas estáticas de termos e privacidade...");
  await ensureDir(`${BUILD_DIR}/terms-of-use`);
  const termsHtml = await createStaticPage(TermsOfUseRoute);
  await Deno.writeTextFile(`${BUILD_DIR}/terms-of-use/index.html`, termsHtml);

  await ensureDir(`${BUILD_DIR}/privacy-policy`);
  const privacyHtml = await createStaticPage(PrivacyPolicyRoute);
  await Deno.writeTextFile(
    `${BUILD_DIR}/privacy-policy/index.html`,
    privacyHtml,
  );

  console.log("[web] Gerando páginas estáticas de chat e login...");
  await ensureDir(`${BUILD_DIR}/chat`);
  const chatHtml = await createStaticPage(ChatRoute);
  await Deno.writeTextFile(`${BUILD_DIR}/chat/index.html`, chatHtml);

  await ensureDir(`${BUILD_DIR}/login`);
  const loginHtml = await createStaticPage(LoginRoute);
  await Deno.writeTextFile(`${BUILD_DIR}/login/index.html`, loginHtml);

  console.log("[web] Criando _redirects com exceções e fallback SPA...");
  const redirects = [
    // rotas estáticas que devem ser servidas como páginas próprias
    "/terms-of-use   /terms-of-use   200",
    "/privacy-policy   /privacy-policy   200",
    "/site   /site   200",
    "/chat   /chat   200",
    "/login   /login   200",
    // fallback SPA para quaisquer outras rotas
    "/*   /index.html   200",
  ].join("\n") + "\n";
  await Deno.writeTextFile(REDIRECTS_FILE, redirects);

  console.log("[web] Escrevendo regras de cache (_headers)...");
  const headers = [
    "/index.html\n  Cache-Control: no-cache, no-store, must-revalidate\n",
    "/terms-of-use\n  Cache-Control: no-cache, no-store, must-revalidate\n",
    "/privacy-policy\n  Cache-Control: no-cache, no-store, must-revalidate\n",
    "/chat\n  Cache-Control: no-cache, no-store, must-revalidate\n",
    "/login\n  Cache-Control: no-cache, no-store, must-revalidate\n",
    "/static/*\n  Cache-Control: public, max-age=31536000, immutable\n",
    "/shared/*\n  Cache-Control: public, max-age=31536000, immutable\n",
    "/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n",
  ].join("\n");
  await Deno.writeTextFile(HEADERS_FILE, headers);

  console.log("[web] Build finalizado com sucesso.");
  Deno.exit(0);
}

console.error(
  "[web] Comando inválido. Use uma das opções suportadas (ex.: --run).",
);
Deno.exit(1);
