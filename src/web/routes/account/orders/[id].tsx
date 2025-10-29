import type { Handlers, PageProps } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { resolveFunctionsAuth } from "../../../../core/infra/api/config.ts";

const formatBRL = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatDateTimeBR = (iso: string): string =>
  new Date(iso).toLocaleString("pt-BR");

const paymentStatusPt = (s?: string | null): string => {
  const map: Record<string, string> = {
    pending_payment: "Pagamento pendente",
    paid: "Pago",
    canceled: "Cancelado",
    failed: "Falhou",
    refunded: "Reembolsado",
  };
  if (!s) return "-";
  return map[s] ?? s.replaceAll("_", " ");
};

const fulfillmentStatusPt = (s?: string | null): string => {
  const map: Record<string, string> = {
    queued: "Na fila",
    processing: "Em processamento",
    waiting_customer: "Aguardando cliente",
    qa: "Qualidade",
    delivered: "Entregue",
    completed: "Concluído",
    canceled: "Cancelado",
  };
  if (!s) return "-";
  return map[s] ?? s.replaceAll("_", " ");
};

interface Item {
  id: string;
  title: string;
  quantity: number;
  unitPriceCents: number;
  totalPriceCents: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Data {
  order: {
    id: string;
    status: string;
    fulfillmentStatus?: string | null;
    amountCents: number;
    notes?: string | null;
    dueAt?: string | null;
    progress?: number | null;
    createdAt: string;
    updatedAt: string;
  } | null;
  items: Item[];
}

export const handler: Handlers<Data> = {
  async GET(req, ctx) {
    const user = await getUserFromRequest(req);
    if (!user) return Response.redirect(new URL("/login", req.url), 307);
    const orderId = ctx.params.id;
    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    let order: Data["order"] = null;
    let items: Item[] = [];
    if (baseUrl && authHeader && orderId) {
      try {
        const or = await fetch(
          `${baseUrl}/order_request/${encodeURIComponent(orderId)}`,
          {
            headers: { authorization: authHeader, accept: "application/json" },
          },
        );
        if (or.ok) {
          const d = await or.json();
          // checagem básica de ownership: customerId deve bater
          const customerId = String(d.customerId ?? d.customer_id ?? "");
          if (customerId && customerId !== user.id) {
            return new Response("Forbidden", { status: 403 });
          }
          order = {
            id: String(d.id ?? ""),
            status: String(d.status ?? "pending_payment"),
            fulfillmentStatus:
              (d.fulfillmentStatus ?? d.fulfillment_status ?? null),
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
        const ir = await fetch(
          `${baseUrl}/order_item/by_order?orderId=${
            encodeURIComponent(orderId)
          }`,
          {
            headers: { authorization: authHeader, accept: "application/json" },
          },
        );
        if (ir.ok) {
          const list = await ir.json().catch(() => []);
          if (Array.isArray(list)) {
            items = list.map((m) => ({
              id: String(m.id ?? ""),
              title: String(m.title ?? ""),
              quantity: Number(m.quantity ?? 0),
              unitPriceCents: Number(
                m.unitPriceCents ?? m.unit_price_cents ?? 0,
              ),
              totalPriceCents: Number(
                m.totalPriceCents ?? m.total_price_cents ?? 0,
              ),
              active: Boolean(m.active ?? true),
              createdAt: String(
                m.createdAt ?? m.created_at ?? new Date().toISOString(),
              ),
              updatedAt: String(
                m.updatedAt ?? m.updated_at ?? new Date().toISOString(),
              ),
            })).filter((x) => x.id);
          }
        }
      } catch {
        // noop
      }
    }
    return ctx.render({ order, items });
  },
};

export default function AccountOrderDetailRoute(props: PageProps<Data>) {
  const { order, items } = props.data;
  if (!order) {
    return (
      <div class="mx-auto max-w-3xl p-6">
        <h1 class="mb-4 text-2xl font-bold">Pedido</h1>
        <div class="text-base-content/60">Pedido não encontrado.</div>
      </div>
    );
  }
  const overdue = order.dueAt && new Date(order.dueAt).getTime() < Date.now() &&
    order.fulfillmentStatus !== "completed";
  return (
    <div class="mx-auto max-w-5xl p-6">
      <a href="/account/orders" class="link text-sm">← Voltar</a>
      <h1 class="mb-4 mt-2 text-2xl font-bold">Pedido {order.id}</h1>
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section class="rounded-xl border border-base-200 bg-base-100 p-4 lg:col-span-1">
          <div class="text-sm font-semibold text-base-content/70 mb-2">
            Resumo
          </div>
          <div class="text-xs text-base-content/70">Pagamento</div>
          <div>{paymentStatusPt(order.status)}</div>
          <div class="mt-2 text-xs text-base-content/70">Execução</div>
          <div>{fulfillmentStatusPt(order.fulfillmentStatus)}</div>
          <div class="mt-2 text-xs text-base-content/70">SLA (entrega)</div>
          <div class={overdue ? "text-red-600" : ""}>
            {order.dueAt ? formatDateTimeBR(order.dueAt) : "-"}
          </div>
          <div class="mt-2 text-xs text-base-content/70">Progresso</div>
          <div class="w-full h-2 bg-base-200 rounded">
            <div
              class="h-2 bg-primary rounded"
              style={{
                width: `${Math.max(0, Math.min(100, order.progress ?? 0))}%`,
              }}
            />
          </div>
          <div class="mt-2 text-xs text-base-content/70">Valor</div>
          <div>{formatBRL(order.amountCents)}</div>
          <div class="mt-2 text-xs text-base-content/70">Criado</div>
          <div>{formatDateTimeBR(order.createdAt)}</div>
          <div class="mt-2 text-xs text-base-content/70">Atualizado</div>
          <div>{formatDateTimeBR(order.updatedAt)}</div>
          {order.notes && (
            <>
              <div class="mt-2 text-xs text-base-content/70">Notas</div>
              <div class="whitespace-pre-wrap text-sm">{order.notes}</div>
            </>
          )}
        </section>
        <section class="rounded-xl border border-base-200 bg-base-100 p-4 lg:col-span-2">
          <div class="text-sm font-semibold text-base-content/70 mb-2">
            Itens
          </div>
          <div class="overflow-auto rounded-xl border border-base-200">
            <table class="min-w-full text-sm">
              <thead class="bg-base-200 text-left">
                <tr>
                  <th class="px-3 py-2">Título</th>
                  <th class="px-3 py-2">Qtd</th>
                  <th class="px-3 py-2">Unitário</th>
                  <th class="px-3 py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      class="px-3 py-4 text-center text-base-content/60"
                    >
                      Nenhum item
                    </td>
                  </tr>
                )}
                {items.map((it) => (
                  <tr class="border-t border-base-200">
                    <td class="px-3 py-2">{it.title}</td>
                    <td class="px-3 py-2">{it.quantity}</td>
                    <td class="px-3 py-2">{formatBRL(it.unitPriceCents)}</td>
                    <td class="px-3 py-2">{formatBRL(it.totalPriceCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
