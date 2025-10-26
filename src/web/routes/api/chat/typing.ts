import type { Handlers } from "$fresh/server.ts";
import { RealtimeHub } from "../../../../core/infra/supabase/realtime/RealtimeHub.ts";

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
  async POST(req) {
    try {
      const body = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const cookies = parseCookies(req);
      const conversationId = String(
        body?.conversationId ?? cookies["chat_cid"] ?? "",
      ).trim();
      const typing = Boolean(body?.typing ?? true);
      if (!conversationId) {
        return new Response(
          JSON.stringify({ error: "conversationId ausente" }),
          {
            status: 400,
            headers: { "content-type": "application/json" },
          },
        );
      }
      const hub = RealtimeHub.get();
      hub.ensureStarted();
      // Usuário público (anônimo): não temos id/email; emitimos apenas a flag.
      hub.emitTyping({ conversationId, typing });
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

export default function ApiChatTyping() {
  return null;
}
