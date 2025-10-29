import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { createOrdersRepository } from "../../../../features/orders/data/repository/orders.repository.ts";
import { resolveFunctionsAuth } from "../../../../../core/infra/api/config.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }

    const { id } = ctx.params as { id: string };
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const repo = createOrdersRepository();
    const order = await repo.getById(id);
    if (!order) {
      return new Response(JSON.stringify({ error: "Pedido não encontrado" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    }
    let [items, logs] = await Promise.all([
      repo.getItemsByOrder(id),
      repo.logsForOrder(id),
    ]);
    // Fallback: quando itens não estiverem consolidados, tentar ler do snapshot do order_request
    if (!items || items.length === 0) {
      try {
        const { baseUrl, authHeader } = resolveFunctionsAuth(null);
        if (baseUrl && authHeader) {
          const r = await fetch(
            `${baseUrl}/order_request/${encodeURIComponent(id)}`,
            {
              headers: {
                authorization: authHeader,
                accept: "application/json",
              },
            },
          );
          const d = await r.json().catch(() => ({} as Record<string, unknown>));
          const raw = (d as Record<string, unknown>)["items"] as
            | Array<Record<string, unknown>>
            | undefined;
          if (Array.isArray(raw) && raw.length) {
            items = raw.map((it) => ({
              id: String(it["id"] ?? crypto.randomUUID()),
              title: String(it["title"] ?? ""),
              quantity: Number(it["quantity"] ?? 0),
              unitPriceCents: Number(
                it["unitPriceCents"] ?? it["unit_price_cents"] ?? 0,
              ),
              totalPriceCents: Number(
                it["totalPriceCents"] ?? it["total_price_cents"] ??
                  ((Number(it["unitPriceCents"] ?? 0) *
                    Number(it["quantity"] ?? 0)) || 0),
              ),
              active: true,
              createdAt: order.createdAt,
              updatedAt: order.updatedAt,
            }));
          }
        }
      } catch { /* noop */ }
    }
    return new Response(
      JSON.stringify({ order, items, logs }),
      { headers: { "content-type": "application/json" } },
    );
  },
  async PATCH(req, ctx) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }

    const { id } = ctx.params as { id: string };
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const notes = (body as Record<string, unknown>)["notes"] as
      | string
      | undefined;
    const itemsAdd =
      Array.isArray((body as Record<string, unknown>)["itemsAdd"])
        ? (body as { itemsAdd: Array<Record<string, unknown>> }).itemsAdd
        : [];
    const itemsUpdate =
      Array.isArray((body as Record<string, unknown>)["itemsUpdate"])
        ? (body as { itemsUpdate: Array<Record<string, unknown>> }).itemsUpdate
        : [];
    const itemsRemove =
      Array.isArray((body as Record<string, unknown>)["itemsRemove"])
        ? (body as { itemsRemove: Array<string> }).itemsRemove
        : [];

    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    if (!baseUrl || !authHeader) {
      return new Response(
        JSON.stringify({ error: "Configuração de API ausente" }),
        {
          status: 500,
          headers: { "content-type": "application/json" },
        },
      );
    }

    const headers = {
      authorization: authHeader,
      accept: "application/json",
      "content-type": "application/json",
    } as const;

    // Consolidar itens do snapshot em order_items para evitar "sumir" ao adicionar novos
    try {
      const orRes = await fetch(
        `${baseUrl}/order_request/${encodeURIComponent(id)}`,
        {
          headers: { authorization: authHeader, accept: "application/json" },
        },
      );
      const orJson = await orRes.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const snapItems =
        Array.isArray((orJson as Record<string, unknown>)["items"])
          ? ((orJson as { items: Array<Record<string, unknown>> }).items)
          : [];
      const exRes = await fetch(
        `${baseUrl}/order_item/by_order?orderId=${encodeURIComponent(id)}`,
        {
          headers: { authorization: authHeader, accept: "application/json" },
        },
      );
      const exJson = await exRes.json().catch(() =>
        [] as Array<Record<string, unknown>>
      );
      const existing = Array.isArray(exJson) ? exJson : [];
      const exists = (s: Record<string, unknown>) => {
        const pid = String(s["productId"] ?? s["product_id"] ?? "");
        const title = String(s["title"] ?? "");
        return existing.some((e) =>
          (pid && String(e["product_id"] ?? e["productId"] ?? "") === pid) ||
          (title && String(e["title"] ?? "") === title)
        );
      };
      for (const s of snapItems) {
        if (exists(s)) continue;
        const productId = String(s["productId"] ?? "");
        const title = String(s["title"] ?? "");
        const quantity = Math.max(1, Number(s["quantity"] ?? 1));
        const unitPriceCents = Math.max(0, Number(s["unitPriceCents"] ?? 0));
        const totalPriceCents = unitPriceCents * quantity;
        if (!title) continue;
        await fetch(`${baseUrl}/order_item`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            orderId: id,
            productId: productId || undefined,
            title,
            quantity,
            unitPriceCents,
            totalPriceCents,
          }),
        }).catch(() => undefined);
      }
    } catch { /* noop */ }

    // Update notes if provided
    if (notes !== undefined) {
      await fetch(`${baseUrl}/order_request/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ notes }),
      }).catch(() => undefined);
    }

    // Add items
    for (const it of itemsAdd) {
      const productId = String(it["productId"] ?? "");
      const title = String(it["title"] ?? "");
      const quantity = Math.max(1, Number(it["quantity"] ?? 1));
      const unitPriceCents = Math.max(0, Number(it["unitPriceCents"] ?? 0));
      const totalPriceCents = unitPriceCents * quantity;
      if (!productId || !title) continue;
      await fetch(`${baseUrl}/order_item`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          orderId: id,
          productId,
          title,
          quantity,
          unitPriceCents,
          totalPriceCents,
        }),
      }).catch(() => undefined);
    }

    // Update items
    for (const it of itemsUpdate) {
      const itemId = String(it["id"] ?? "");
      if (!itemId) continue;
      const quantity = (it["quantity"] != null)
        ? Math.max(1, Number(it["quantity"]))
        : undefined;
      const unitPriceCents = (it["unitPriceCents"] != null)
        ? Math.max(0, Number(it["unitPriceCents"]))
        : undefined;
      const totalPriceCents = (quantity != null || unitPriceCents != null)
        ? (Math.max(1, Number(quantity ?? it["quantity"] ?? 1)) *
          Math.max(0, Number(unitPriceCents ?? it["unitPriceCents"] ?? 0)))
        : undefined;
      await fetch(`${baseUrl}/order_item/${encodeURIComponent(itemId)}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ quantity, unitPriceCents, totalPriceCents }),
      }).catch(() => undefined);
    }

    // Remove items
    for (const itemId of itemsRemove) {
      if (!itemId) continue;
      await fetch(`${baseUrl}/order_item/${encodeURIComponent(itemId)}`, {
        method: "DELETE",
        headers: { authorization: authHeader, accept: "application/json" },
      }).catch(() => undefined);
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminOrderById() {
  return null;
}
