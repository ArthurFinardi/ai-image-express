import { resolveFunctionsAuth } from "../../../../../core/infra/api/config.ts";
import type {
  FulfillmentStatus,
  OrderListItem,
  OrderStatus,
} from "../../domain/entities/order.entity.ts";
import type {
  IOrdersRepository,
  OrderCounterItem,
  OrderLogItem,
  OrdersFilters,
} from "../../domain/repository/orders.repository.ts";

export class OrdersRepository implements IOrdersRepository {
  async list(params: OrdersFilters): Promise<OrderListItem[]> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    if (!baseUrl || !authHeader) return [];
    const qp = new URLSearchParams();
    if (params.q) qp.set("q", params.q);
    if (params.status) qp.set("status", String(params.status));
    if (params.fulfillmentStatus) {
      qp.set("fulfillmentStatus", String(params.fulfillmentStatus));
    }
    const page = Math.max(1, Number(params.page ?? 1));
    const pageSize = Math.min(100, Math.max(5, Number(params.pageSize ?? 10)));
    qp.set("limit", String(pageSize));
    qp.set("offset", String((page - 1) * pageSize));

    const url = `${baseUrl}/order_request?${qp.toString()}`;
    const r = await fetch(url, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const list = await r.json().catch(() => []);
    if (!Array.isArray(list)) return [];
    return list
      .map((d) => ({
        id: String(d.id ?? d.orderRequestId ?? ""),
        status: String(d.status ?? "pending_payment") as OrderStatus,
        fulfillmentStatus:
          (d.fulfillmentStatus ?? d.fulfillment_status ?? null) as
            | FulfillmentStatus
            | null,
        amountCents: Number(d.amountCents ?? d.amount_cents ?? 0),
        notes: (d.notes ?? null) as string | null,
        dueAt: (d.dueAt ?? d.due_at ?? null) as string | null,
        progress: (d.progress ?? null) as number | null,
        createdAt: String(
          d.createdAt ?? d.created_at ?? new Date().toISOString(),
        ),
        updatedAt: String(
          d.updatedAt ?? d.updated_at ?? new Date().toISOString(),
        ),
      }))
      .filter((x) => x.id);
  }

  async counters(): Promise<OrderCounterItem[]> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    if (!baseUrl || !authHeader) return [];
    const r = await fetch(`${baseUrl}/order_counters`, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const list = await r.json().catch(() => []);
    if (!Array.isArray(list)) return [];
    return list
      .map((it) => ({
        status: String(it.status ?? ""),
        totalOrders: Number(it.totalOrders ?? it.total_orders ?? 0),
      }))
      .filter((x) => Boolean(x.status));
  }

  async getById(id: string): Promise<OrderListItem | null> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    if (!baseUrl || !authHeader) return null;
    const r = await fetch(
      `${baseUrl}/order_request/${encodeURIComponent(id)}`,
      {
        headers: { authorization: authHeader, accept: "application/json" },
      },
    );
    const d = await r.json().catch(() => ({} as Record<string, unknown>));
    if (!r.ok || !d || !d["id"]) return null;
    return {
      id: String(d.id),
      status: String(d.status ?? "pending_payment") as OrderStatus,
      fulfillmentStatus:
        (d.fulfillmentStatus ?? d.fulfillment_status ?? null) as
          | FulfillmentStatus
          | null,
      amountCents: Number(d.amountCents ?? d.amount_cents ?? 0),
      notes: (d.notes ?? null) as string | null,
      dueAt: (d.dueAt ?? d.due_at ?? null) as string | null,
      progress: (d.progress ?? null) as number | null,
      createdAt: String(
        d.createdAt ?? d.created_at ?? new Date().toISOString(),
      ),
      updatedAt: String(
        d.updatedAt ?? d.updated_at ?? new Date().toISOString(),
      ),
    };
  }

  async getItemsByOrder(orderId: string): Promise<
    Array<{
      id: string;
      title: string;
      quantity: number;
      unitPriceCents: number;
      totalPriceCents: number;
      active: boolean;
      createdAt: string;
      updatedAt: string;
    }>
  > {
    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    if (!baseUrl || !authHeader) return [];
    const url = `${baseUrl}/order_item/by_order?orderId=${
      encodeURIComponent(orderId)
    }`;
    const r = await fetch(url, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const list = await r.json().catch(() => []);
    if (!Array.isArray(list)) return [];
    return list.map((m) => ({
      id: String(m.id ?? ""),
      title: String(m.title ?? ""),
      quantity: Number(m.quantity ?? 0),
      unitPriceCents: Number(m.unitPriceCents ?? m.unit_price_cents ?? 0),
      totalPriceCents: Number(m.totalPriceCents ?? m.total_price_cents ?? 0),
      active: Boolean(m.active ?? true),
      createdAt: String(
        m.createdAt ?? m.created_at ?? new Date().toISOString(),
      ),
      updatedAt: String(
        m.updatedAt ?? m.updated_at ?? new Date().toISOString(),
      ),
    })).filter((x) => x.id);
  }

  async logsForOrder(orderId: string): Promise<OrderLogItem[]> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    if (!baseUrl || !authHeader) return [];

    // 1) Prefer new dedicated timeline API
    try {
      const turl = `${baseUrl}/order_timeline/by_order?orderId=${
        encodeURIComponent(orderId)
      }&limit=200`;
      const tr = await fetch(turl, {
        headers: { authorization: authHeader, accept: "application/json" },
      });
      const tlist = await tr.json().catch(() => []);
      if (Array.isArray(tlist) && tlist.length) {
        return tlist.map((e) => ({
          id: String(e.id ?? ""),
          level: String(e.level ?? "info"),
          source: String(
            (e.category ?? "orders") + (e.eventType ? `:${e.eventType}` : ""),
          ),
          message: String(e.message ?? ""),
          meta: (e.meta ?? null) as Record<string, unknown> | null,
          createdAt: String(
            e.createdAt ?? e.created_at ?? new Date().toISOString(),
          ),
        })).filter((x) => x.id)
          .sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    } catch {
      // fallback below
    }

    // 2) Fallback: legacy system_log (source=orders)
    try {
      const url = `${baseUrl}/system_log/filter?source=orders`;
      const r = await fetch(url, {
        headers: { authorization: authHeader, accept: "application/json" },
      });
      const list = await r.json().catch(() => []);
      if (!Array.isArray(list)) return [];
      return list
        .filter((it) => {
          const meta = it?.meta as Record<string, unknown> | null;
          const oid = meta && (meta["orderRequestId"] ?? meta["order_id"]);
          return String(oid ?? "") === orderId;
        })
        .map((it) => ({
          id: String(it.id ?? ""),
          level: String(it.level ?? "info"),
          source: String(it.source ?? ""),
          message: String(it.message ?? ""),
          meta: (it.meta ?? null) as Record<string, unknown> | null,
          createdAt: String(
            it.createdAt ?? it.created_at ?? new Date().toISOString(),
          ),
        }))
        .sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    } catch {
      return [];
    }
  }
}

export const createOrdersRepository = () => new OrdersRepository();
