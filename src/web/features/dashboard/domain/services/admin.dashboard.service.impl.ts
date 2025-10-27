import {
  resolveFunctionsAuth,
  resolveSupabaseRest,
} from "../../../../../core/infra/api/config.ts";
import type { DashboardOverview } from "../entities/dashboard.entity.ts";
import type { IAdminDashboardService } from "./admin.dashboard.service.ts";
import { createAdminDashboardRepository } from "../../data/repository/admin.dashboard.repository.ts";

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

export class AdminDashboardService implements IAdminDashboardService {
  private readonly repo = createAdminDashboardRepository();

  async getOverview(params: {
    period?: string | null;
    roles: string[];
    origin?: string;
    cookie?: string | null;
  }): Promise<DashboardOverview> {
    const roles = new Set((params.roles ?? []) as string[]);
    const out: DashboardOverview = { roles: [...roles] };

    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    const { from } = parsePeriod(params.period ?? null);

    // Aggregations
    if (baseUrl && authHeader) {
      // Orders
      try {
        const rows = await this.repo.fetchOrderCounters(baseUrl, authHeader);
        let total = 0, open = 0, pending = 0, closed = 0, revenueCents = 0;
        for (const row of rows) {
          const status = String(row.status ?? "");
          const t = Number(row.total_orders ?? 0) || 0;
          const rev = Number(row.total_amount_cents ?? 0) || 0;
          total += t;
          revenueCents += rev;
          if (status === "open") open += t;
          else if (status === "pending") pending += t;
          else if (status === "closed") closed += t;
        }
        const avgTicketCents = total > 0 ? Math.round(revenueCents / total) : 0;
        out.orders = {
          total,
          open,
          pending,
          closed,
          revenueCents,
          avgTicketCents,
        };
      } catch { /* ignore */ }

      // Products
      try {
        const list = await this.repo.fetchProductSummary(baseUrl, authHeader);
        const rows = list.map((p) => ({
          id: String(p.id ?? p.product_id ?? ""),
          title: String(p.title ?? "Produto"),
          revenueCents: Number(p.revenue_cents ?? 0) || 0,
          totalOrders: Number(p.total_orders ?? 0) || 0,
        })).filter((x) => x.id);
        rows.sort((a, b) => b.revenueCents - a.revenueCents);
        out.products = { topByRevenue: rows.slice(0, 5) };
      } catch { /* ignore */ }

      // Customers
      try {
        const list = await this.repo.fetchCustomerSummary(baseUrl, authHeader);
        const rows = list.map((c) => ({
          id: String(c.id ?? c.customer_id ?? ""),
          name: String(c.name ?? ""),
          email: String(c.email ?? ""),
          totalOrders: Number(c.total_orders ?? 0) || 0,
          lastOrderAt: (c.last_order_at ?? null) as string | null,
        })).filter((x) => x.id);
        rows.sort((a, b) => b.totalOrders - a.totalOrders);
        out.customers = { topByOrders: rows.slice(0, 5) };
      } catch { /* ignore */ }
    }

    // Service: open conversations (via our own route, using session cookie)
    if (roles.has("service") && params.origin && params.cookie) {
      try {
        const list = await this.repo.fetchOpenConversations(
          params.origin,
          params.cookie,
        );
        const convs = list.map((d) => ({
          id: String(d.id ?? d.conversationId ?? ""),
          title: String(d.title ?? ""),
          lastMessageAt: (d.lastMessageAt ?? d.last_message_at ?? null) as
            | string
            | null,
          createdAt: (d.createdAt ?? d.created_at ?? null) as string | null,
        })).filter((x) => x.id);
        out.service = { openConversations: convs };
      } catch { /* ignore */ }
    }

    // AI metrics
    try {
      const { supabaseUrl, serviceKey } = resolveSupabaseRest();
      if (supabaseUrl && serviceKey) {
        const msgs = await this.repo.fetchRecentChatMessages(
          supabaseUrl,
          serviceKey,
          from.toISOString(),
        );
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
        let aiCount = 0, convCount = 0, sumResponseMs = 0, responsePairs = 0;
        for (const arr of byConv.values()) {
          arr.sort((a, b) => a.ts - b.ts);
          const hasAI = arr.some((x) => x.role === "agent");
          if (hasAI) convCount += 1;
          aiCount += arr.filter((x) => x.role === "agent").length;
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
        out.ai = {
          messages: aiCount,
          conversations: convCount,
          avgResponseSecs,
        };
      }
    } catch { /* ignore */ }

    return out;
  }
}
