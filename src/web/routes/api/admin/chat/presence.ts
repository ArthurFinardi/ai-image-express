import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../features/auth/data/infra/session.server.ts";
import { RealtimeHub } from "../../../../../core/infra/supabase/realtime/RealtimeHub.ts";

export const handler: Handlers = {
  async POST(req) {
    const user = await getUserFromRequest(req);
    if (!user) return new Response("Unauthorized", { status: 401 });
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const conversationId = String(body?.conversationId ?? "");
    const action = String(body?.action ?? "join");
    if (!conversationId) {
      return new Response(
        JSON.stringify({ error: "conversationId obrigatório" }),
        { status: 400, headers: { "content-type": "application/json" } },
      );
    }
    const hub = RealtimeHub.get();
    const u = { userId: user.id ?? null, email: user.email ?? null };
    if (action === "leave") hub.leavePresence(conversationId, u);
    else hub.joinPresence(conversationId, u);
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminChatPresence() {
  return null;
}
