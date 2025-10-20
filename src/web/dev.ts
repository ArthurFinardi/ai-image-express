import { dev } from "../deps.ts";

/**
 * Inicializa o modo de desenvolvimento do Fresh
 * usando o arquivo `main.ts` como bootstrap.
 */
await dev(import.meta.url, "./app/main.ts");
