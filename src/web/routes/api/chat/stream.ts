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
  GET(req) {
    const url = new URL(req.url);
    const qpId = url.searchParams.get("id") ?? undefined;
    const cookies = parseCookies(req);
    const cookieId = cookies["chat_cid"] ?? undefined;
    const conversationId = (qpId || cookieId || "").trim();
    if (!conversationId) return new Response("Bad Request", { status: 400 });

    const hub = RealtimeHub.get();
    hub.ensureStarted();

    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        const send = (evt: unknown) => {
          try {
            // Filtra por conversa e tipos relevantes
            const e = evt as { type?: string; data?: Record<string, unknown> };
            const type = String(e?.type ?? "");
            if (!type) return;
            if (
              type === "message.created" || type === "typing" ||
              type === "presence.update"
            ) {
              const cid = String(
                (e.data as Record<string, unknown>)?.conversationId ?? "",
              );
              if (cid !== conversationId) return;
              controller.enqueue(enc.encode(`event: message\n`));
              controller.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`));
            }
          } catch { /* noop */ }
        };
        const clientId = crypto.randomUUID();
        const client = { id: clientId, send, close: () => {} };
        hub.addClient(client);
        const iv = setInterval(() => {
          try {
            controller.enqueue(enc.encode(`: ping\n\n`));
          } catch { /* noop */ }
        }, 25000);
        const close = () => {
          clearInterval(iv);
          hub.removeClient(clientId);
          try {
            controller.close();
          } catch { /* noop */ }
        };
        const ac = (req as Request & { signal?: AbortSignal }).signal;
        ac?.addEventListener("abort", close);
      },
    });

    return new Response(stream, {
      headers: {
        "content-type": "text/event-stream",
        "cache-control": "no-cache, no-transform",
        "x-accel-buffering": "no",
        "connection": "keep-alive",
      },
    });
  },
};

export default function ApiChatStream() {
  return null;
}
