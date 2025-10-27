/**
 * Helpers para resolver URLs base e cabeçalhos de autorização
 * para integrações HTTP do web (REST Supabase e Edge Functions/API).
 */

const readEnv = (k: string): string | undefined => {
  try {
    if (typeof Deno !== "undefined" && typeof Deno.env?.get === "function") {
      return Deno.env.get(k) ?? undefined;
    }
  } catch (_) {
    // ignore quando sem acesso a env
  }
  return undefined;
};

/**
 * Resolve credenciais para chamadas REST do Supabase (PostgREST).
 */
export const resolveSupabaseRest = (): {
  supabaseUrl?: string;
  serviceKey?: string;
} => {
  const supabaseUrl = readEnv("SUPABASE_URL");
  const serviceKey = readEnv("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
  return { supabaseUrl, serviceKey } as const;
};

/**
 * Resolve base e Authorization para chamadas em Edge Functions/API.
 * Precedências de auth: SUPABASE_API_AUTHORIZATION > reqAuth > SERVICE_ROLE > ANON_KEY
 */
export const resolveFunctionsAuth = (
  reqAuth?: string | null,
): { baseUrl?: string; authHeader?: string } => {
  const rawBase = readEnv("SUPABASE_API_BASE_URL") ??
    `${readEnv("SUPABASE_URL")}/functions/v1`;
  const baseUrl = (rawBase || "").replace(/\/+$/, "");
  const envAuth = readEnv("SUPABASE_API_AUTHORIZATION") ?? undefined;
  const anon = readEnv("SUPABASE_ANON_KEY") ?? undefined;
  const svc = readEnv("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
  const picked = envAuth || reqAuth ||
    (svc ? `Bearer ${svc}` : (anon ? `Bearer ${anon}` : undefined));
  return { baseUrl, authHeader: picked } as const;
};
