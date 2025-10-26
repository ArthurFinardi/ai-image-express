import { getAnonAuthClient } from "./supabase.auth.client.ts";
import {
  ACCESS_COOKIE,
  type CookieOptions,
  REFRESH_COOKIE,
} from "./session.types.ts";

const defaultCookieOptions: Required<CookieOptions> = {
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 7, // 7 days (ajuste conforme config do Supabase)
};

const serializeCookie = (name: string, value: string, opts?: CookieOptions) => {
  const o = { ...defaultCookieOptions, ...(opts ?? {}) };
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${o.path}`,
    `SameSite=${o.sameSite}`,
    `Max-Age=${o.maxAge}`,
  ];
  if (o.httpOnly) parts.push("HttpOnly");
  if (o.secure) parts.push("Secure");
  return parts.join("; ");
};

export const makeSessionCookies = (
  session: { access_token: string; refresh_token: string; expires_at?: number },
  options?: CookieOptions,
) => [
  serializeCookie(ACCESS_COOKIE, session.access_token, options),
  serializeCookie(REFRESH_COOKIE, session.refresh_token, options),
];

export const clearSessionCookies = (options?: CookieOptions) => {
  const o = { ...defaultCookieOptions, ...(options ?? {}) };
  return [
    `${ACCESS_COOKIE}=; Path=${o.path}; Max-Age=0; SameSite=${o.sameSite}; ${
      o.httpOnly ? "HttpOnly; " : ""
    }${o.secure ? "Secure; " : ""}`.trim(),
    `${REFRESH_COOKIE}=; Path=${o.path}; Max-Age=0; SameSite=${o.sameSite}; ${
      o.httpOnly ? "HttpOnly; " : ""
    }${o.secure ? "Secure; " : ""}`.trim(),
  ];
};

const parseCookieHeader = (
  cookieHeader: string | null,
): Record<string, string> => {
  const jar: Record<string, string> = {};
  if (!cookieHeader) return jar;
  cookieHeader.split(/;\s*/).forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx === -1) return;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    jar[k] = decodeURIComponent(v);
  });
  return jar;
};

// Helpers to access backend API to enrich session with roles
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

const fetchUserRolesByEmail = async (
  email?: string | null,
): Promise<string[] | undefined> => {
  if (!email) return undefined;
  const { baseUrl, authHeader } = resolveApiBaseAndAuth();
  if (!baseUrl || !authHeader) return undefined;
  try {
    const url = `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`;
    const res = await fetch(url, { headers: { Authorization: authHeader } });
    if (!res.ok) return undefined;
    const data = await res.json().catch(() => ({} as Record<string, unknown>));
    const roles = Array.isArray((data as Record<string, unknown>)["roles"])
      ? ((data as Record<string, unknown>)["roles"] as unknown[]).map((r) =>
        String(r)
      )
      : undefined;
    return roles;
  } catch (_) {
    return undefined;
  }
};

export const getUserFromRequest = async (
  request: Request,
): Promise<{ id: string; email?: string | null; roles?: string[] } | null> => {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const access = cookies[ACCESS_COOKIE];
  if (!access) return null;
  const client = getAnonAuthClient();
  const { data, error } = await client.auth.getUser(access);
  if (error || !data.user) return null;
  const roles = await fetchUserRolesByEmail(data.user.email ?? null);
  return { id: data.user.id, email: data.user.email, roles };
};
