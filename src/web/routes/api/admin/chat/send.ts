import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { AdminMessagesService } from "../../../../features/chat/domain/services/admin.messages.service.ts";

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
      const svc = new AdminMessagesService();
      const res = await svc.send({
        conversationId,
        content,
        currentUserEmail: user.email ?? null,
        reqAuth: req.headers.get("authorization"),
      });
      if ("error" in res) {
        return new Response(JSON.stringify({ error: res.error }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({ ok: true, assistant: { content } }),
        {
          headers: { "content-type": "application/json" },
        },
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
