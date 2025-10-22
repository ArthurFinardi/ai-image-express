import { createHttpClient } from "../../../../core/infra/http/http.client.ts";
import { result } from "../../../../core/helpers/index.ts";

type ApiUser = {
  id: string;
  name: string;
  email: string;
  roles: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
};

const readEnv = (k: string): string | undefined => {
  try {
    if (typeof Deno !== "undefined" && typeof Deno.env?.get === "function") {
      return Deno.env.get(k) ?? undefined;
    }
  } catch (_) {
    // ignore
  }
  return undefined;
};

const resolveApiBaseAndAuth = () => {
  const rawBase = readEnv("SUPABASE_API_BASE_URL") ??
    `${readEnv("SUPABASE_URL")}/functions/v1`;
  const baseUrl = (rawBase || "").replace(/\/+$/, "");
  const authHeader = readEnv("SUPABASE_API_AUTHORIZATION") ??
    (readEnv("SUPABASE_SERVICE_ROLE_KEY")
      ? `Bearer ${readEnv("SUPABASE_SERVICE_ROLE_KEY")}`
      : (readEnv("SUPABASE_ANON_KEY")
        ? `Bearer ${readEnv("SUPABASE_ANON_KEY")}`
        : undefined));
  return { baseUrl, authHeader } as const;
};

const http = createHttpClient({ "Content-Type": "application/json" });

const deriveNameFromEmail = (email: string): string => {
  const local = email.split("@")[0] ?? email;
  return local.trim() || email;
};

/**
 * Garante que o usuário exista na base (tabela users, via API) e atualiza
 * lastLoginAt + active=true a cada login.
 */
export const syncUserOnLogin = async (email: string): Promise<void> => {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return;
  const { baseUrl, authHeader } = resolveApiBaseAndAuth();
  if (!baseUrl || !authHeader) return; // sem config, não bloqueia login

  const headers = { Authorization: authHeader } as const;
  // 1) tenta buscar por email diretamente
  const byEmailRes = await http.get<ApiUser>({
    url: `${baseUrl}/user/by-email`,
    headers,
    query: { email: normalizedEmail },
  });
  const handled = result.from(byEmailRes);
  const found: ApiUser | null = handled.isSuccess()
    ? handled.SuccessValue().data as ApiUser
    : null;
  const nowIso = new Date().toISOString();

  // 2) atualiza se existir
  if (found?.id) {
    const putRes = await http.put<ApiUser>({
      url: `${baseUrl}/user/${found.id}`,
      headers,
      body: { lastLoginAt: nowIso, active: true },
    });
    void putRes; // ignore outcome
    return;
  }

  // 3) cria se não existir
  const name = deriveNameFromEmail(normalizedEmail);
  const postRes = await http.post<ApiUser>({
    url: `${baseUrl}/user`,
    headers,
    body: {
      name,
      email: normalizedEmail,
      roles: ["chat"],
      active: true,
      lastLoginAt: nowIso,
    },
  });
  void postRes;
};
