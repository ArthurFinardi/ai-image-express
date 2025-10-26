import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const user = await getUserFromRequest(req);
      const roles = new Set((user?.roles ?? []) as string[]);
      if (!user) return new Response("Unauthorized", { status: 401 });
      if (!roles.has("service")) {
        return new Response("Forbidden", { status: 403 });
      }
      const body = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const conversationId = String(body?.conversationId ?? "").trim();
      if (!conversationId) {
        return new Response(
          JSON.stringify({ error: "conversationId obrigatório" }),
          {
            status: 400,
            headers: { "content-type": "application/json" },
          },
        );
      }
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
      if (!supabaseUrl || !serviceKey) {
        return new Response(
          JSON.stringify({ error: "Configuração REST ausente" }),
          {
            status: 500,
            headers: { "content-type": "application/json" },
          },
        );
      }
      const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversation_reads`);
      rest.searchParams.set("on_conflict", "conversation_id,user_id");
      const payload = {
        conversation_id: conversationId,
        user_id: user.id,
        last_seen_at: new Date().toISOString(),
      } as const;
      const r = await fetch(rest, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          authorization: `Bearer ${serviceKey}`,
          accept: "application/json",
          "content-type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        } as unknown as HeadersInit,
        body: JSON.stringify(payload),
      });
      if (!r.ok) {
        // Fallback: try PATCH (update existing row)
        const patch = new URL(`${supabaseUrl}/rest/v1/chat_conversation_reads`);
        patch.searchParams.set("conversation_id", `eq.${conversationId}`);
        patch.searchParams.set("user_id", `eq.${user.id}`);
        const r2 = await fetch(patch, {
          method: "PATCH",
          headers: {
            apikey: serviceKey,
            authorization: `Bearer ${serviceKey}`,
            accept: "application/json",
            "content-type": "application/json",
            Prefer: "return=minimal",
          } as unknown as HeadersInit,
          body: JSON.stringify({ last_seen_at: payload.last_seen_at }),
        });
        if (!r2.ok) {
          return new Response(
            JSON.stringify({ error: "Falha ao registrar leitura" }),
            {
              status: 502,
              headers: { "content-type": "application/json" },
            },
          );
        }
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "content-type": "application/json" },
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Erro inesperado";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiAdminChatReads() {
  return null;
}
