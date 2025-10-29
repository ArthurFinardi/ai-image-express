import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { resolveFunctionsAuth } from "../../../../core/infra/api/config.ts";

export const handler: Handlers = {
  async GET(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim() || undefined;
    const status = (url.searchParams.get("status") ?? "").trim() || undefined;
    const fulfillmentStatus =
      (url.searchParams.get("fulfillmentStatus") ?? "").trim() || undefined;
    const page = url.searchParams.get("page");
    const pageSize = url.searchParams.get("pageSize");
    const limit = pageSize ? Math.min(100, Math.max(5, Number(pageSize))) : 10;
    const offset = page ? (Math.max(1, Number(page)) - 1) * limit : 0;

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
    const qp = new URLSearchParams();
    if (q) qp.set("q", q);
    if (status) qp.set("status", status);
    if (fulfillmentStatus) qp.set("fulfillmentStatus", fulfillmentStatus);
    qp.set("limit", String(limit));
    qp.set("offset", String(offset));
    const res = await fetch(`${baseUrl}/order_request?${qp.toString()}`, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const list = await res.json().catch(() => []);
    const items = Array.isArray(list)
      ? list.map((d) => ({
        id: String(d.id ?? d.orderRequestId ?? ""),
        status: String(d.status ?? "pending_payment"),
        fulfillmentStatus:
          (d.fulfillmentStatus ?? d.fulfillment_status ?? null),
        customerId: String(d.customerId ?? d.customer_id ?? ""),
        amountCents: Number(d.amountCents ?? d.amount_cents ?? 0),
        notes: (d.notes ?? null) as string | null,
        createdAt: String(
          d.createdAt ?? d.created_at ?? new Date().toISOString(),
        ),
        updatedAt: String(
          d.updatedAt ?? d.updated_at ?? new Date().toISOString(),
        ),
      })).filter((x) => x.id)
      : [];
    return new Response(JSON.stringify({ items }), {
      headers: { "content-type": "application/json" },
      status: 200,
    });
  },

  async POST(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }

    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const customerId = String(
      (body as Record<string, unknown>).customerId ?? "",
    ).trim();
    const notesRaw = (body as Record<string, unknown>).notes;
    const notes = notesRaw == null ? null : String(notesRaw);

    if (!customerId) {
      return new Response(
        JSON.stringify({ error: "Cliente obrigatório" }),
        { status: 400, headers: { "content-type": "application/json" } },
      );
    }

    // Suporta dois formatos de criação:
    // a) Estruturado com itens: { items: [{ productId, title, quantity, unitPriceCents }] }
    // b) Simples/manual: { productId, title, quantity, unitPriceCents }
    const itemsRaw = (body as Record<string, unknown>).items as
      | Array<Record<string, unknown>>
      | undefined;

    let payload: Record<string, unknown>;
    if (Array.isArray(itemsRaw) && itemsRaw.length > 0) {
      const items = itemsRaw
        .map((it) => {
          const pid = String(it["productId"] ?? "").trim();
          const title = String(it["title"] ?? "").trim();
          const quantity = Math.max(1, Math.floor(Number(it["quantity"] ?? 1)));
          const unitPriceCents = Math.max(
            1,
            Math.floor(Number(it["unitPriceCents"] ?? 0)),
          );
          if (
            !pid || !title || !Number.isFinite(unitPriceCents) ||
            unitPriceCents <= 0
          ) {
            return null;
          }
          const totalPriceCents = unitPriceCents * quantity;
          return {
            productId: pid,
            title,
            quantity,
            unitPriceCents,
            totalPriceCents,
          };
        })
        .filter(Boolean) as Array<{
          productId: string;
          title: string;
          quantity: number;
          unitPriceCents: number;
          totalPriceCents: number;
        }>;
      if (items.length === 0) {
        return new Response(
          JSON.stringify({ error: "Itens inválidos" }),
          { status: 400, headers: { "content-type": "application/json" } },
        );
      }
      const amountCents = items.reduce(
        (acc, it) => acc + it.totalPriceCents,
        0,
      );
      payload = {
        customerId,
        productId: items[0].productId,
        status: "pending_payment",
        amountCents,
        items,
        notes,
      };
    } else {
      const productId = String(
        (body as Record<string, unknown>).productId ?? "manual",
      ).trim();
      const title = String((body as Record<string, unknown>).title ?? "")
        .trim();
      const quantityRaw = (body as Record<string, unknown>).quantity;
      const unitPriceRaw = (body as Record<string, unknown>).unitPrice;
      const unitPriceCentsRaw =
        (body as Record<string, unknown>).unitPriceCents;
      const quantity = quantityRaw != null
        ? Math.max(1, Math.floor(Number(quantityRaw)))
        : 1;
      const unitPriceCents = unitPriceCentsRaw != null
        ? Math.max(1, Math.floor(Number(unitPriceCentsRaw)))
        : Math.max(1, Math.floor(Number(unitPriceRaw ?? 0) * 100));
      if (!title) {
        return new Response(
          JSON.stringify({ error: "Título obrigatório" }),
          { status: 400, headers: { "content-type": "application/json" } },
        );
      }
      payload = {
        customerId,
        productId,
        status: "pending_payment",
        amountCents: unitPriceCents * quantity,
        items: [
          {
            productId,
            title,
            quantity,
            unitPriceCents,
            totalPriceCents: unitPriceCents * quantity,
          },
        ],
        notes,
      };
    }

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

    const res = await fetch(`${baseUrl}/order_request`, {
      method: "POST",
      headers: {
        authorization: authHeader,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({} as Record<string, unknown>));
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: data?.message ?? "Falha ao criar pedido" }),
        {
          status: 400,
          headers: { "content-type": "application/json" },
        },
      );
    }
    // Registrar timeline inicial (não bloqueante)
    try {
      const orderId = String((data as Record<string, unknown>)["id"] ?? "");
      if (orderId) {
        const tHeaders = {
          authorization: authHeader,
          accept: "application/json",
          "content-type": "application/json",
        };
        const createdAt = new Date().toISOString();
        // Evento: pedido criado
        await fetch(`${baseUrl}/order_timeline`, {
          method: "POST",
          headers: tHeaders,
          body: JSON.stringify({
            orderId,
            category: "order",
            eventType: "order.created",
            message: "Pedido criado",
            meta: {
              amountCents: (data as Record<string, unknown>)["amountCents"] ??
                null,
              itemsCount:
                Array.isArray((data as Record<string, unknown>)["items"])
                  ? ((data as { items: unknown[] }).items.length)
                  : undefined,
            },
            createdAt,
          }),
        });
        // Evento: pagamento pendente
        await fetch(`${baseUrl}/order_timeline`, {
          method: "POST",
          headers: tHeaders,
          body: JSON.stringify({
            orderId,
            category: "payment",
            eventType: "payment.pending",
            message: "Pagamento pendente",
            meta: { paymentFrom: null, paymentTo: "pending_payment" },
            createdAt,
          }),
        });
      }
    } catch { /* noop */ }

    return new Response(JSON.stringify({ ok: true, order: data }), {
      status: 201,
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminOrders() {
  return null;
}
