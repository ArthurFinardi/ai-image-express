import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { PublicChatService } from "../../../features/chat/domain/services/public.chat.service.impl.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const authUser = await getUserFromRequest(req);
      const body = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const content = String((body as Record<string, unknown>).content ?? "");
      const conversationId =
        (body as Record<string, unknown>).conversationId != null
          ? String((body as Record<string, unknown>).conversationId)
          : undefined;
      const forceNew = Boolean(
        (body as Record<string, unknown>).newConversation,
      );
      if (!content) {
        return new Response(JSON.stringify({ error: "Conteúdo inválido" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const svc = new PublicChatService();
      const res = await svc.send({
        req,
        content,
        conversationId,
        forceNew,
        currentUserEmail: authUser?.email ?? null,
      });
      if (res.error) {
        return new Response(JSON.stringify({ error: res.error }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }
      const payload = {
        ok: true,
        conversationId: res.conversationId,
        user: { content },
        assistant: null,
      };
      const headers = new Headers({ "content-type": "application/json" });
      for (const c of res.cookiesToSet ?? []) {
        const parts = [
          `${c.name}=${encodeURIComponent(c.value)}`,
          "Path=/",
          "SameSite=Lax",
          c.maxAge ? `Max-Age=${c.maxAge}` : undefined,
        ].filter(Boolean) as string[];
        headers.append("set-cookie", parts.join("; "));
      }
      return new Response(JSON.stringify(payload), { headers });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiChatSend() {
  return null;
}
