import type { Handlers } from "$fresh/server.ts";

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
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? undefined;
    const limit = Number(url.searchParams.get("limit") ?? 50);
    const cookies = parseCookies(req);
    const conversationId = id ?? cookies["chat_cid"] ?? "";
    if (!conversationId) {
      return new Response(JSON.stringify({ error: "Conversa não definida" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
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
    const res = await fetch(
      `${baseUrl}/chat_message/conversations/${conversationId}/messages?limit=${limit}`,
      { headers: { authorization: chosenAuth } },
    );
    const data = await res.json().catch(() => ({}));
    return new Response(JSON.stringify(data), {
      status: res.status,
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiChatHistory() {
  return null;
}
