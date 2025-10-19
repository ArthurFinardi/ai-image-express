const args = new Set(Deno.args);

const runCommand = async (commandArgs: string[]) => {
  const command = new Deno.Command(Deno.execPath(), {
    args: commandArgs,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  const child = command.spawn();
  const status = await child.status;
  if (status.success) {
    return;
  }
  Deno.exit(status.code ?? 1);
};

if (args.has("--run")) {
  await runCommand([
    "run",
    "-A",
    "--watch=src/web/routes/,src/web/features/,src/web/shared/,src/web/app/",
    "src/web/dev.ts",
  ]);
  Deno.exit(0);
}

console.error(
  "[web] Comando inválido. Use uma das opções suportadas (ex.: --run).",
);
Deno.exit(1);
