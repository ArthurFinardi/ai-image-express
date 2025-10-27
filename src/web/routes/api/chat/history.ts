import type { Handlers } from "$fresh/server.ts";
import { PublicChatService } from "../../../features/chat/domain/services/public.chat.service.impl.ts";

const parseCookies = (req: Request): Record<string, string> => {
  const raw = req.headers.get("cookie") ?? "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const [k, v] = part.split("=");
    if (k && v) out[k.trim()] = decodeURIComponent(v.trim());
  }
  return out;
};

export const handler: Handlers = {
  async GET(req) {
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? undefined;
    const limit = Number(url.searchParams.get("limit") ?? 50);
    const cookies = parseCookies(req);
    const conversationId = id ?? cookies["chat_cid"] ?? "";
    if (!conversationId) {
      return new Response(JSON.stringify({ error: "Conversa não definida" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const svc = new PublicChatService();
    const data = await svc.history({ req, conversationId, limit });
    return new Response(JSON.stringify(data), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiChatHistory() {
  return null;
}
