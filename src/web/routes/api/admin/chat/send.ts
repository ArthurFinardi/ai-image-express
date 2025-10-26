import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async POST(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("service")) {
      return new Response("Forbidden", { status: 403 });
    }
    try {
      const body = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const conversationId = String(body?.conversationId ?? "");
      const content = String(body?.content ?? "");
      if (!conversationId || !content) {
        return new Response(JSON.stringify({ error: "Parâmetros inválidos" }), {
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

      // Resolve id interno do agente (tabela users) a partir do e-mail da sessão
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
          const d = await r.json().catch(() => ({}));
          if (r.ok && (d as Record<string, unknown>)?.["id"]) {
            internalUserId = String((d as Record<string, unknown>)["id"]);
          }
        }
      } catch {
        internalUserId = null;
      }

      const resMsg = await fetch(
        `${baseUrl}/chat_message/conversations/${conversationId}/messages`,
        {
          method: "POST",
          headers: {
            authorization: chosenAuth,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            senderRole: "agent",
            senderId: internalUserId ?? null,
            content,
            contentType: "text",
          }),
        },
      );
      const dataMsg = await resMsg.json().catch(() => ({}));
      if (!resMsg.ok) {
        return new Response(
          JSON.stringify({
            error: String(
              dataMsg?.message || dataMsg?.error || "Falha ao enviar",
            ),
          }),
          { status: 502, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({ ok: true, assistant: { content } }),
        { headers: { "content-type": "application/json" } },
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiAdminChatSend() {
  return null;
}
