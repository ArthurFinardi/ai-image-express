import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../features/auth/data/infra/session.server.ts";

const parseCookies = (req: Request): Record<string, string> => {
  const raw = req.headers.get("cookie") ?? "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const [k, v] = part.split("=");
    if (k && v) out[k.trim()] = decodeURIComponent(v.trim());
  }
  return out;
};

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const cookies = parseCookies(req);
    const _anonChatId = cookies["chat_aid"] ?? undefined;
    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);
    if (!baseUrl || !chosenAuth) {
      return new Response(JSON.stringify({ error: "Configuração ausente" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    const url = new URL(req.url);
    const limit = Number(url.searchParams.get("limit") ?? 20);
    const qp = new URLSearchParams();
    // logs de debug de entrada
    console.log("[chat/conversations] incoming", {
      path: url.pathname + url.search,
      limit,
      hasSession: Boolean(user),
      sessionEmail: user?.email ?? null,
      hasAnonChatCookie: Boolean(_anonChatId),
      env: {
        hasBaseUrl: Boolean(baseUrl),
        hasEnvAuthorization: Boolean(envAuth),
        hasReqAuthorization: Boolean(reqAuth),
        hasAnonKey: Boolean(anonKey),
      },
    });
    // Resolve usuário interno (users) por e-mail
    let internalUserId: string | null = null;
    try {
      const email = user?.email ?? undefined;
      if (email) {
        console.log("[chat/conversations] resolving user by email", { email });
        const r = await fetch(
          `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
          {
            headers: {
              authorization: chosenAuth,
              "content-type": "application/json",
            },
          },
        );
        const body = await r.json().catch(() => ({}));
        internalUserId = r.ok && body?.id ? String(body.id) : null;
        console.log("[chat/conversations] user lookup", {
          status: r.status,
          ok: r.ok,
          resolvedUserId: internalUserId,
        });
      }
    } catch (_e) {
      internalUserId = null;
    }
    qp.set("limit", String(limit));
    const _headers = {
      authorization: chosenAuth,
      "content-type": "application/json",
    } as const;
    if (!internalUserId) {
      // usuário não autenticado: não lista conversas (sidebar nem aparece)
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    // Prefer PostgREST direto para evitar erro 400 da função remota
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
    const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const restAuth = serviceKey || anon;
    if (!supabaseUrl || !restAuth) {
      console.log("[chat/conversations] missing SUPABASE_URL or keys for REST");
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversations`);
    rest.searchParams.set("select", "*");
    rest.searchParams.set("created_by_user_id", `eq.${internalUserId}`);
    rest.searchParams.append("order", "last_message_at.desc.nullsfirst");
    rest.searchParams.append("order", "created_at.desc");
    rest.searchParams.set("limit", String(limit));
    const r = await fetch(rest, {
      headers: {
        apikey: restAuth,
        authorization: `Bearer ${restAuth}`,
        accept: "application/json",
      },
    });
    const d = await r.json().catch(() => []);
    console.log("[chat/conversations] REST response", {
      status: r.status,
      ok: r.ok,
      length: Array.isArray(d) ? d.length : null,
      preview: Array.isArray(d) && d.length > 0
        ? { id: d[0]?.id ?? null }
        : null,
    });
    return new Response(JSON.stringify(Array.isArray(d) ? d : []), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiChatConversations() {
  return null;
}
