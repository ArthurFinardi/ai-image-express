import type { Handlers } from "$fresh/server.ts";
import { SupabaseClientFactory } from "../../../../../core/infra/supabase/index.ts";
import { getUserFromRequest } from "../../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async POST(req) {
    const user = await getUserFromRequest(req);
    if (!user) return new Response("Unauthorized", { status: 401 });
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const conversationId = String(body?.conversationId ?? "");
    if (!conversationId) {
      return new Response(
        JSON.stringify({ error: "conversationId obrigatório" }),
        { status: 400, headers: { "content-type": "application/json" } },
      );
    }
    const client = new SupabaseClientFactory().withConfig({
      serviceRoleKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined,
    }).getClient();
    const now = new Date().toISOString();
    const { error } = await client.from("chat_conversation_reads").upsert({
      conversation_id: conversationId,
      user_id: user.id,
      last_seen_at: now,
    }, { onConflict: "conversation_id,user_id" });
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 502,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ ok: true, lastSeenAt: now }), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminChatReads() {
  return null;
}
