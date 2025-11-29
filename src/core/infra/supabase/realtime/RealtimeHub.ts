import { SupabaseClientFactory } from "../index.ts";

type RealtimeEvent =
  | { type: "conversation.inserted"; data: Record<string, unknown> }
  | { type: "conversation.updated"; data: Record<string, unknown> }
  | { type: "conversation.deleted"; data: Record<string, unknown> }
  | { type: "message.created"; data: Record<string, unknown> }
  | { type: "order.updated"; data: Record<string, unknown> }
  | { type: "order.timeline"; data: Record<string, unknown> }
  | {
    type: "typing";
    data: {
      conversationId: string;
      userId?: string | null;
      email?: string | null;
      typing: boolean;
      at: string;
    };
  }
  | {
    type: "presence.update";
    data: {
      conversationId: string;
      users: Array<{ userId?: string | null; email?: string | null }>;
    };
  };

type Client = {
  id: string;
  send: (evt: RealtimeEvent) => void;
  close: () => void;
};

/**
 * RealtimeHub mantém uma única assinatura com o Supabase Realtime e
 * multiplica eventos para clientes SSE conectados.
 */
export class RealtimeHub {
  private static instance: RealtimeHub | null = null;
  private clients = new Map<string, Client>();
  private started = false;
  private presence = new Map<
    string,
    Map<string, { userId?: string | null; email?: string | null }>
  >();

  static get(): RealtimeHub {
    if (!RealtimeHub.instance) RealtimeHub.instance = new RealtimeHub();
    return RealtimeHub.instance;
  }

  addClient(client: Client) {
    this.clients.set(client.id, client);
  }
  removeClient(id: string) {
    this.clients.delete(id);
  }

  private broadcast(evt: RealtimeEvent) {
    for (const c of this.clients.values()) {
      try {
        c.send(evt);
      } catch (_) {
        // noop
      }
    }
  }

  ensureStarted() {
    if (this.started) return;
    this.started = true;

    const client = new SupabaseClientFactory().withConfig({
      serviceRoleKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined,
    }).getClient();

    // Conversations changes
    client.channel("realtime:public:chat_conversations").on(
      "postgres_changes",
      { event: "*", schema: "public", table: "chat_conversations" },
      (payload: Record<string, unknown>) => {
        const row = (payload["new"] ?? payload["old"]) as
          | Record<string, unknown>
          | undefined;
        if (!row) return;
        const data = normalizeConversation(row);
        const type = (() => {
          const e = String(payload["eventType"] ?? payload["event"] ?? "");
          if (e === "INSERT") return "conversation.inserted" as const;
          if (e === "DELETE") return "conversation.deleted" as const;
          return "conversation.updated" as const;
        })();
        this.broadcast({ type, data });
      },
    ).subscribe();

    // Messages changes (only inserts)
    client.channel("realtime:public:chat_conversation_messages").on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "chat_conversation_messages",
      },
      (payload: Record<string, unknown>) => {
        const row = payload["new"] as Record<string, unknown> | undefined;
        if (!row) return;
        const data = normalizeMessage(row);
        this.broadcast({ type: "message.created", data });
      },
    ).subscribe();

    // Orders changes (updates/inserts/deletes)
    client.channel("realtime:public:order_requests").on(
      "postgres_changes",
      { event: "*", schema: "public", table: "order_requests" },
      (payload: Record<string, unknown>) => {
        const row = (payload["new"] ?? payload["old"]) as
          | Record<string, unknown>
          | undefined;
        if (!row) return;
        const data = normalizeOrder(row);
        this.broadcast({ type: "order.updated", data });
      },
    ).subscribe();

    // Order timeline (append-only)
    client.channel("realtime:public:order_timeline").on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "order_timeline" },
      (payload: Record<string, unknown>) => {
        const row = payload["new"] as Record<string, unknown> | undefined;
        if (!row) return;
        const data = normalizeOrderTimeline(row);
        this.broadcast({ type: "order.timeline", data });
      },
    ).subscribe();
  }

  emitTyping(
    input: {
      conversationId: string;
      userId?: string | null;
      email?: string | null;
      typing: boolean;
    },
  ) {
    const at = new Date().toISOString();
    this.broadcast({ type: "typing", data: { ...input, at } });
  }

  joinPresence(
    conversationId: string,
    user: { userId?: string | null; email?: string | null },
  ) {
    const id = conversationId;
    const key = user.userId ?? user.email ?? "unknown";
    if (!this.presence.has(id)) this.presence.set(id, new Map());
    this.presence.get(id)!.set(key, user);
    this.pushPresence(id);
  }

  leavePresence(
    conversationId: string,
    user: { userId?: string | null; email?: string | null },
  ) {
    const id = conversationId;
    const key = user.userId ?? user.email ?? "unknown";
    const set = this.presence.get(id);
    if (set) {
      set.delete(key);
      if (set.size === 0) this.presence.delete(id);
    }
    this.pushPresence(id);
  }

  private pushPresence(conversationId: string) {
    const set = this.presence.get(conversationId);
    const users = set ? Array.from(set.values()) : [];
    this.broadcast({
      type: "presence.update",
      data: { conversationId, users },
    });
  }
}

const normalizeConversation = (r: Record<string, unknown>) => ({
  id: r["id"],
  title: r["title"] ?? null,
  status: r["status"] ?? "open",
  pinned: Boolean(r["pinned"] ?? false),
  archived: Boolean(r["archived"] ?? false),
  assignedAgentId: r["assigned_agent_id"] ?? null,
  createdByUserId: r["created_by_user_id"] ?? null,
  lastMessageAt: r["last_message_at"] ?? null,
  updatedAt: r["updated_at"] ?? null,
});

const normalizeMessage = (r: Record<string, unknown>) => ({
  id: r["id"],
  conversationId: r["conversation_id"],
  senderRole: r["sender_role"],
  content: r["content"],
  contentType: r["content_type"] ?? null,
  metadata: r["metadata"] ?? null,
  createdAt: r["created_at"],
});

const normalizeOrder = (r: Record<string, unknown>) => ({
  id: r["id"],
  status: r["status"],
  fulfillmentStatus: r["fulfillment_status"],
  amountCents: r["amount_cents"],
  dueAt: r["due_at"],
  progress: r["progress"],
  updatedAt: r["updated_at"],
});

const normalizeOrderTimeline = (r: Record<string, unknown>) => ({
  id: r["id"],
  orderId: r["order_id"],
  category: r["category"],
  eventType: r["event_type"],
  level: r["level"],
  message: r["message"],
  meta: r["meta"] ?? null,
  createdAt: r["created_at"],
});
