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
      const typing = Boolean(body?.typing);
      if (!conversationId) {
        return new Response(
          JSON.stringify({ error: "conversationId obrigatório" }),
          {
            status: 400,
            headers: { "content-type": "application/json" },
          },
        );
      }
      const hub = RealtimeHub.get();
      hub.ensureStarted();
      hub.emitTyping({
        conversationId,
        userId: user.id,
        email: user.email ?? null,
        typing,
      });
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

export default function ApiAdminChatTyping() {
  return null;
}
