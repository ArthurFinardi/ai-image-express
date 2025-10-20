import { start } from "../../deps.ts";
import config from "../fresh.config.ts";
import manifest from "../fresh.gen.ts";

/**
 * Ponto de entrada da aplicação web.
 * Executa o servidor Fresh com o manifesto das rotas geradas.
 */
await start(manifest, config);
