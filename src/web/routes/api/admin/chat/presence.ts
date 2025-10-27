import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { AdminPresenceService } from "../../../../features/chat/domain/services/admin.presence.service.ts";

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
      const svc = new AdminPresenceService();
      const info = { userId: user.id, email: user.email ?? null };
      if (action === "join") svc.join(conversationId, info);
      else svc.leave(conversationId, info);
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
