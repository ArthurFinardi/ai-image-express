import type { Handlers } from "$fresh/server.ts";
import { RealtimeHub } from "../../../../../core/infra/supabase/realtime/RealtimeHub.ts";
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
      const action = String(body?.action ?? "").trim();
      if (!conversationId || (action !== "join" && action !== "leave")) {
        return new Response(JSON.stringify({ error: "parâmetros inválidos" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const hub = RealtimeHub.get();
      hub.ensureStarted();
      const info = { userId: user.id, email: user.email ?? null };
      if (action === "join") hub.joinPresence(conversationId, info);
      else hub.leavePresence(conversationId, info);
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

export default function ApiAdminChatPresence() {
  return null;
}
