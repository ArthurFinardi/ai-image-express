import type { Handlers } from "$fresh/server.ts";
import { RealtimeHub } from "../../../../../core/infra/supabase/realtime/RealtimeHub.ts";
import { getUserFromRequest } from "../../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("service")) {
      return new Response("Forbidden", { status: 403 });
    }

    const hub = RealtimeHub.get();
    hub.ensureStarted();

    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        const send = (evt: unknown) => {
          try {
            controller.enqueue(enc.encode(`event: message\n`));
            controller.enqueue(enc.encode(`data: ${JSON.stringify(evt)}\n\n`));
          } catch (_) { /* noop */ }
        };
        const clientId = crypto.randomUUID();
        const client = {
          id: clientId,
          send,
          close: () => {},
        };
        hub.addClient(client);
        // keep-alive
        const iv = setInterval(() => {
          try {
            controller.enqueue(enc.encode(`: ping\n\n`));
          } catch { /* noop */ }
        }, 25000);
        // cleanup
        const close = () => {
          clearInterval(iv);
          hub.removeClient(clientId);
          try {
            controller.close();
          } catch { /* noop */ }
        };
        // Abort handling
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

export default function ApiAdminChatStream() {
  return null;
}
