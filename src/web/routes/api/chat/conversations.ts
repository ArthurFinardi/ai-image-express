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
    // Resolve usuário interno (users) por e-mail
    let internalUserId: string | null = null;
    try {
      const email = user?.email ?? undefined;
      if (email) {
        const r = await fetch(
          `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
          {
            headers: {
              authorization: chosenAuth,
              "content-type": "application/json",
            },
          },
        );
        if (r.ok) {
          const u = await r.json();
          internalUserId = String(u.id ?? "");
        }
      }
    } catch (_e) {
      internalUserId = null;
    }
    qp.set("limit", String(limit));
    const headers = {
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
    qp.set("userId", internalUserId);
    const r = await fetch(`${baseUrl}/chat_message/conversations?${qp}`, {
      headers,
    });
    const d = await r.json().catch(() => []);
    return new Response(JSON.stringify(Array.isArray(d) ? d : []), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiChatConversations() {
  return null;
}
