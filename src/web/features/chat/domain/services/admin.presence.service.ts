import { RealtimeHub } from "../../../../../core/infra/supabase/realtime/RealtimeHub.ts";

export class AdminPresenceService {
  private getHub() {
    const hub = RealtimeHub.get();
    hub.ensureStarted();
    return hub;
  }

  stream(req: Request): Response {
    const hub = this.getHub();
    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        const send = (evt: unknown) => {
          try {
            controller.enqueue(enc.encode(`event: message\n`));
            controller.enqueue(enc.encode(`data: ${JSON.stringify(evt)}\n\n`));
          } catch { /* noop */ }
        };
        const clientId = crypto.randomUUID();
        const client = {
          id: clientId,
          send,
          close: () => {},
        };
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
  }

  join(conversationId: string, info: { userId: string; email: string | null }) {
    const hub = this.getHub();
    hub.joinPresence(conversationId, info);
  }

  leave(
    conversationId: string,
    info: { userId: string; email: string | null },
  ) {
    const hub = this.getHub();
    hub.leavePresence(conversationId, info);
  }

  typing(
    conversationId: string,
    info: { userId?: string | null; email?: string | null; typing: boolean },
  ) {
    const hub = this.getHub();
    hub.emitTyping({
      conversationId,
      userId: info.userId,
      email: info.email,
      typing: info.typing,
    });
  }

  streamConversation(req: Request, conversationId: string): Response {
    const hub = this.getHub();
    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        const send = (evt: unknown) => {
          try {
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
  }
}
