import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../features/auth/data/infra/session.server.ts";

type DashboardResponse = {
  roles: string[];
  orders?: {
    total: number;
    open: number;
    pending: number;
    closed: number;
    revenueCents: number;
    avgTicketCents: number;
  };
  products?: {
    topByRevenue: Array<{
      id: string;
      title: string;
      revenueCents: number;
      totalOrders: number;
    }>;
  };
  customers?: {
    topByOrders: Array<{
      id: string;
      name: string;
      email: string;
      totalOrders: number;
      lastOrderAt: string | null;
    }>;
  };
  service?: {
    openConversations: Array<{
      id: string;
      title: string;
      lastMessageAt?: string | null;
      createdAt?: string | null;
    }>;
  };
};

const parsePeriod = (s: string | null): { from: Date; label: string } => {
  const now = new Date();
  const key = (s ?? "30d").toLowerCase();
  if (key === "1h" || key === "60m") {
    return { from: new Date(now.getTime() - 60 * 60 * 1000), label: "1h" };
  }
  if (key === "1d" || key === "24h") {
    return { from: new Date(now.getTime() - 24 * 60 * 60 * 1000), label: "1d" };
  }
  if (key === "7d") {
    return {
      from: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      label: "7d",
    };
  }
  if (key === "90d") {
    return {
      from: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
      label: "90d",
    };
  }
  return {
    from: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
    label: "30d",
  };
};

export const handler: Handlers = {
  async GET(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    // /home já exige 'system', então aqui retornamos 403 apenas por consistência
    if (!roles.has("system")) return new Response("Forbidden", { status: 403 });

    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);

    const url = new URL(req.url);
    const { from } = parsePeriod(url.searchParams.get("period"));
    const out: DashboardResponse = { roles: [...roles] };

    // Aggregations: orders counters and revenue
    if (baseUrl && chosenAuth) {
      // Orders (order_counters)
      try {
        const r = await fetch(`${baseUrl}/order_counters`, {
          headers: { authorization: chosenAuth, accept: "application/json" },
        });
        const list = await r.json().catch(() => []);
        if (Array.isArray(list)) {
          let total = 0;
          let open = 0;
          let pending = 0;
          let closed = 0;
          let revenueCents = 0;
          for (const row of list as Array<Record<string, unknown>>) {
            const status = String(row.status ?? "");
            const t = Number(row.total_orders ?? 0) || 0;
            const rev = Number(row.total_amount_cents ?? 0) || 0;
            total += t;
            revenueCents += rev;
            if (status === "open") open += t;
            else if (status === "pending") pending += t;
            else if (status === "closed") closed += t;
          }
          const avgTicketCents = total > 0
            ? Math.round(revenueCents / total)
            : 0;
          out.orders = {
            total,
            open,
            pending,
            closed,
            revenueCents,
            avgTicketCents,
          };
        }
      } catch {
        // ignore
      }

      // Products (product_summary)
      try {
        const r = await fetch(`${baseUrl}/product_summary`, {
          headers: { authorization: chosenAuth, accept: "application/json" },
        });
        const list = await r.json().catch(() => []);
        if (Array.isArray(list)) {
          const rows = (list as Array<Record<string, unknown>>)
            .map((p) => ({
              id: String(p.id ?? p.product_id ?? ""),
              title: String(p.title ?? "Produto"),
              revenueCents: Number(p.revenue_cents ?? 0) || 0,
              totalOrders: Number(p.total_orders ?? 0) || 0,
            }))
            .filter((x) => x.id);
          rows.sort((a, b) => b.revenueCents - a.revenueCents);
          out.products = { topByRevenue: rows.slice(0, 5) };
        }
      } catch {
        // ignore
      }

      // Customers (customer_summary)
      try {
        const r = await fetch(`${baseUrl}/customer_summary`, {
          headers: { authorization: chosenAuth, accept: "application/json" },
        });
        const list = await r.json().catch(() => []);
        if (Array.isArray(list)) {
          const rows = (list as Array<Record<string, unknown>>)
            .map((c) => ({
              id: String(c.id ?? c.customer_id ?? ""),
              name: String(c.name ?? ""),
              email: String(c.email ?? ""),
              totalOrders: Number(c.total_orders ?? 0) || 0,
              lastOrderAt: (c.last_order_at ?? null) as string | null,
            }))
            .filter((x) => x.id);
          rows.sort((a, b) => b.totalOrders - a.totalOrders);
          out.customers = { topByOrders: rows.slice(0, 5) };
        }
      } catch {
        // ignore
      }
    }

    // Service: open conversations (via our own route, reusing session cookie)
    if (roles.has("service")) {
      try {
        const url = new URL(req.url);
        const origin = `${url.protocol}//${url.host}`;
        const r = await fetch(
          `${origin}/api/admin/chat/conversations?status=open&limit=10`,
          {
            headers: { cookie: req.headers.get("cookie") ?? "" },
          },
        );
        const list = await r.json().catch(() => []);
        if (Array.isArray(list)) {
          const convs = (list as Array<Record<string, unknown>>)
            .map((d) => ({
              id: String(d.id ?? d.conversationId ?? ""),
              title: String(d.title ?? ""),
              lastMessageAt: (d.lastMessageAt ?? d.last_message_at ?? null) as
                | string
                | null,
              createdAt: (d.createdAt ?? d.created_at ?? null) as string | null,
            }))
            .filter((x) => x.id);
          out.service = { openConversations: convs };
        }
      } catch {
        // ignore
      }
    }

    // AI agents performance (global) by scanning recent chat messages
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
      if (supabaseUrl && serviceKey) {
        const rest = new URL(
          `${supabaseUrl}/rest/v1/chat_conversation_messages`,
        );
        rest.searchParams.set(
          "select",
          "conversation_id,sender_role,created_at",
        );
        rest.searchParams.set("created_at", `gte.${from.toISOString()}`);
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
        if (Array.isArray(msgs)) {
          type M = {
            conversation_id?: string;
            sender_role?: string;
            created_at?: string;
          };
          const byConv = new Map<string, Array<{ role: string; ts: number }>>();
          for (const m of msgs as M[]) {
            const id = String(m.conversation_id ?? "");
            if (!id) continue;
            const role = String(m.sender_role ?? "");
            const ts = Date.parse(String(m.created_at ?? ""));
            if (!Number.isFinite(ts)) continue;
            const arr = byConv.get(id) ?? [];
            arr.push({ role, ts });
            byConv.set(id, arr);
          }
          let aiCount = 0;
          let convCount = 0;
          let sumResponseMs = 0;
          let responsePairs = 0;
          for (const arr of byConv.values()) {
            arr.sort((a, b) => a.ts - b.ts);
            const hasAI = arr.some((x) => x.role === "agent");
            if (hasAI) convCount += 1;
            aiCount += arr.filter((x) => x.role === "agent").length;
            // compute user->agent response time pairs
            for (let i = 0; i < arr.length; i++) {
              if (arr[i].role === "user") {
                const t0 = arr[i].ts;
                const next = arr.slice(i + 1).find((z) => z.role === "agent");
                if (next) {
                  sumResponseMs += Math.max(0, next.ts - t0);
                  responsePairs += 1;
                }
              }
            }
          }
          const avgResponseSecs = responsePairs > 0
            ? Math.round(sumResponseMs / responsePairs / 1000)
            : 0;
          (out as Record<string, unknown>)["ai"] = {
            messages: aiCount,
            conversations: convCount,
            avgResponseSecs,
          };
        }
      }
    } catch {
      // ignore
    }

    return new Response(JSON.stringify(out), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminDashboard() {
  return null;
}
