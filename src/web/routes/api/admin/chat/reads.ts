import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { AdminReadsService } from "../../../../features/chat/domain/services/admin.reads.service.ts";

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
      const svc = new AdminReadsService();
      const res = await svc.markRead(conversationId, user.id);
      if ("error" in res) {
        return new Response(JSON.stringify({ error: res.error }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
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
