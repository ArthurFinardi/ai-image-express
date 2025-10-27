export class PublicChatRepository {
  async resolveUserIdByEmail(
    baseUrl: string,
    authHeader: string,
    email: string,
  ): Promise<string | null> {
    try {
      const r = await fetch(
        `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
        {
          headers: {
            authorization: authHeader,
            "content-type": "application/json",
          },
        },
      );
      const d = await r.json().catch(() => ({}));
      return r.ok && d && (d as Record<string, unknown>)["id"]
        ? String((d as Record<string, unknown>)["id"])
        : null;
    } catch {
      return null;
    }
  }

  async openConversation(
    baseUrl: string,
    authHeader: string,
    body: Record<string, unknown>,
  ): Promise<Response> {
    return await fetch(`${baseUrl}/chat_message/conversations`, {
      method: "POST",
      headers: {
        authorization: authHeader,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }

  async sendMessage(
    baseUrl: string,
    authHeader: string,
    conversationId: string,
    body: Record<string, unknown>,
  ): Promise<Response> {
    return await fetch(
      `${baseUrl}/chat_message/conversations/${conversationId}/messages`,
      {
        method: "POST",
        headers: {
          authorization: authHeader,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
  }

  async fetchMessages(
    baseUrl: string,
    authHeader: string,
    conversationId: string,
    limit: number,
  ): Promise<unknown> {
    const r = await fetch(
      `${baseUrl}/chat_message/conversations/${conversationId}/messages?limit=${limit}`,
      {
        headers: { authorization: authHeader },
      },
    );
    return await r.json().catch(() => ({}));
  }

  async listConversationsByUserRest(
    supabaseUrl: string,
    restAuth: string,
    createdByUserId: string,
    opts: { limit: number; archived: boolean; q?: string },
  ): Promise<unknown[]> {
    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversations`);
    rest.searchParams.set("select", "*");
    rest.searchParams.set("created_by_user_id", `eq.${createdByUserId}`);
    rest.searchParams.set("active", "eq.true");
    rest.searchParams.set("archived", `eq.${opts.archived}`);
    rest.searchParams.append("order", "pinned.desc");
    rest.searchParams.append("order", "last_message_at.desc.nullsfirst");
    rest.searchParams.append("order", "created_at.desc");
    rest.searchParams.set("limit", String(opts.limit));
    if (opts.q) {
      // Fallback simples: por título ou tags, para manter semântica básica
      const v = opts.q.trim();
      rest.searchParams.set("or", `(title.ilike.*${v}*,tags.ov.{${v}})`);
    }
    const r = await fetch(rest, {
      headers: {
        apikey: restAuth,
        authorization: `Bearer ${restAuth}`,
        accept: "application/json",
      },
    });
    const d = await r.json().catch(() => []);
    return Array.isArray(d) ? d : [];
  }
}

export const createPublicChatRepository = () => new PublicChatRepository();
