import type { Handlers } from "$fresh/server.ts";
import { AdminPresenceService } from "../../../features/chat/domain/services/admin.presence.service.ts";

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
  GET(req) {
    const url = new URL(req.url);
    const qpId = url.searchParams.get("id") ?? undefined;
    const cookies = parseCookies(req);
    const cookieId = cookies["chat_cid"] ?? undefined;
    const conversationId = (qpId || cookieId || "").trim();
    if (!conversationId) return new Response("Bad Request", { status: 400 });

    const svc = new AdminPresenceService();
    return svc.streamConversation(req, conversationId);
  },
};

export default function ApiChatStream() {
  return null;
}
