import {
  createClient,
  nodeProcess,
  type SupabaseClient,
} from "../../../deps.ts";
import { SupabaseConfig } from "./supabase_config.ts";

const SUPABASE_URL_KEY = "SUPABASE_URL";
const SUPABASE_ANON_KEY = "SUPABASE_ANON_KEY";
const SUPABASE_SERVICE_ROLE_KEY = "SUPABASE_SERVICE_ROLE_KEY";

/**
 * Interface que abstrai o acesso ao client do Supabase.
 * Exemplo de uso:
 * ```ts
 * const provider: SupabaseClientProvider = new SupabaseClientFactory();
 * const client = provider.getClient();
 * const { data } = await client.from("products").select();
 * ```
 */
export interface SupabaseClientProvider {
  getClient(): SupabaseClient;
  withConfig(config: Partial<SupabaseConfig>): SupabaseClientProvider;
}

/**
 * Recupera configuracao padrao a partir das variaveis de ambiente.
 * Exemplo de uso:
 * ```ts
 * const config = loadSupabaseConfigFromEnv();
 * ```
 */
export const loadSupabaseConfigFromEnv = (): SupabaseConfig => {
  const url = readEnv(SUPABASE_URL_KEY);
  const anonKey = readEnv(SUPABASE_ANON_KEY);
  const serviceRoleKey = readEnv(SUPABASE_SERVICE_ROLE_KEY);

  if (!url) {
    throw new Error(
      `Variavel ${SUPABASE_URL_KEY} nao encontrada. Configure via env (ex.: .env ou variáveis do Deploy).`,
    );
  }

  if (!anonKey && !serviceRoleKey) {
    throw new Error(
      "Defina SUPABASE_ANON_KEY ou SUPABASE_SERVICE_ROLE_KEY para autenticar o client.",
    );
  }

  return {
    url,
    anonKey: anonKey ?? undefined,
    serviceRoleKey: serviceRoleKey ?? undefined,
  };
};

/**
 * Implementacao padrao que entrega uma instancia singleton do client Supabase.
 * Exemplo de uso:
 * ```ts
 * const factory = new SupabaseClientFactory();
 * const adminClient = factory.withConfig({
 *   serviceRoleKey: "service-role-key",
 * }).getClient();
 * ```
 */
export class SupabaseClientFactory implements SupabaseClientProvider {
  private readonly config: SupabaseConfig;
  private cachedClient: SupabaseClient | null = null;

  constructor(config: SupabaseConfig = loadSupabaseConfigFromEnv()) {
    this.config = config;
  }

  /**
   * Cria ou reutiliza a instancia do SupabaseClient.
   * Exemplo de uso:
   * ```ts
   * const factory = new SupabaseClientFactory();
   * const client = factory.getClient();
   * ```
   */
  getClient(): SupabaseClient {
    if (this.cachedClient) {
      return this.cachedClient;
    }

    const accessToken = selectAccessKey(this.config);
    this.cachedClient = createClient(this.config.url, accessToken, {
      auth: {
        persistSession: false,
        detectSessionInUrl: false,
      },
    });

    return this.cachedClient;
  }

  /**
   * Retorna nova fabrica com configuracao mesclada.
   * Exemplo de uso:
   * ```ts
   * const factory = new SupabaseClientFactory();
   * const serviceFactory = factory.withConfig({ serviceRoleKey: "srv-key" });
   * ```
   */
  withConfig(config: Partial<SupabaseConfig>): SupabaseClientProvider {
    return new SupabaseClientFactory({
      ...this.config,
      ...config,
    });
  }
}

/**
 * Seleciona a chave adequada (service role ou anon).
 * Exemplo de uso:
 * ```ts
 * const token = selectAccessKey({
 *   url: "https://project.supabase.co",
 *   serviceRoleKey: "service-role-key",
 * });
 * ```
 */
const selectAccessKey = (config: SupabaseConfig): string => {
  if (config.serviceRoleKey) {
    return config.serviceRoleKey;
  }

  if (config.anonKey) {
    return config.anonKey;
  }

  throw new Error(
    "Nenhuma chave Supabase informada. Configure anonKey ou serviceRoleKey.",
  );
};

/**
 * Recupera variaveis de ambiente para Node ou Deno.
 * Exemplo de uso:
 * ```ts
 * const url = readEnv("SUPABASE_URL");
 * ```
 */
const readEnv = (key: string): string | undefined => {
  if (typeof Deno !== "undefined" && typeof Deno.env?.get === "function") {
    try {
      return Deno.env.get(key) ?? undefined;
    } catch {
      // Ignorado quando Deno.env nao permite acesso (Edge Functions restringem por default).
    }
  }

  if (nodeProcess?.env) {
    return nodeProcess.env[key];
  }

  return undefined;
};
