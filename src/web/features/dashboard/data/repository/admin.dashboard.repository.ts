export class AdminDashboardRepository {
  async fetchOrderCounters(baseUrl: string, authHeader: string) {
    const r = await fetch(`${baseUrl}/order_counters`, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const list = await r.json().catch(() => []);
    return Array.isArray(list) ? list as Array<Record<string, unknown>> : [];
  }

  async fetchProductSummary(baseUrl: string, authHeader: string) {
    const r = await fetch(`${baseUrl}/product_summary`, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const list = await r.json().catch(() => []);
    return Array.isArray(list) ? list as Array<Record<string, unknown>> : [];
  }

  async fetchCustomerSummary(baseUrl: string, authHeader: string) {
    const r = await fetch(`${baseUrl}/customer_summary`, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const list = await r.json().catch(() => []);
    return Array.isArray(list) ? list as Array<Record<string, unknown>> : [];
  }

  async fetchOpenConversations(origin: string, cookie: string) {
    const r = await fetch(
      `${origin}/api/admin/chat/conversations?status=open&limit=10`,
      { headers: { cookie } },
    );
    const list = await r.json().catch(() => []);
    return Array.isArray(list) ? list as Array<Record<string, unknown>> : [];
  }

  async fetchRecentChatMessages(
    supabaseUrl: string,
    serviceKey: string,
    fromIso: string,
  ) {
    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversation_messages`);
    rest.searchParams.set("select", "conversation_id,sender_role,created_at");
    rest.searchParams.set("created_at", `gte.${fromIso}`);
    rest.searchParams.set("order", "created_at.desc");
    rest.searchParams.set("limit", "800");
    const rr = await fetch(rest, {
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        accept: "application/json",
      },
    });
    const msgs = await rr.json().catch(() => []);
    return Array.isArray(msgs) ? msgs as Array<Record<string, unknown>> : [];
  }
}

export const createAdminDashboardRepository = () =>
  new AdminDashboardRepository();
