import type { HomeGreeting } from "./entities/home.entity.ts";

/**
 * Contrato do repositório da feature Home.
 * Responsável por obter/guardar dados do domínio (ex.: via HTTP/Supabase).
 */
export interface IHomeRepository {
  /**
   * Obtém a mensagem de boas‑vindas apresentada na página inicial.
   */
  getGreeting(): Promise<HomeGreeting>;
}
