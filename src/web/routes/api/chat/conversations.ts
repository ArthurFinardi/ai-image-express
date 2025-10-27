import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { PublicChatService } from "../../../features/chat/domain/services/public.chat.service.impl.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const user = await getUserFromRequest(req);
      const url = new URL(req.url);
      const limit = Number(url.searchParams.get("limit") ?? 20);
      const archived = (url.searchParams.get("archived") ?? "false") === "true";
      const q = (url.searchParams.get("q") ?? "").trim() || undefined;
      const svc = new PublicChatService();
      const items = await svc.listConversations({
        req,
        currentUserEmail: user?.email ?? null,
        limit,
        archived,
        q,
      });
      return new Response(JSON.stringify(items), {
        headers: { "content-type": "application/json" },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiChatConversations() {
  return null;
}
