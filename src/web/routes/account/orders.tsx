import type { Handlers, PageProps } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../core/infra/auth/session.server.ts";
import { resolveFunctionsAuth } from "../../../core/infra/api/config.ts";
import type {
  FulfillmentStatus,
  OrderListItem,
  OrderStatus,
} from "../../features/orders/domain/entities/order.entity.ts";

interface Data {
  orders: OrderListItem[];
}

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

export const handler: Handlers<Data> = {
  async GET(req, ctx) {
    const user = await getUserFromRequest(req);
    if (!user) {
      const url = new URL(req.url);
      url.pathname = "/login";
      return Response.redirect(url, 307);
    }
    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    let orders: OrderListItem[] = [];
    if (baseUrl && authHeader) {
      try {
        const qp = new URLSearchParams();
        qp.set("customerId", String(user.id));
        qp.set("limit", "50");
        const r = await fetch(`${baseUrl}/order_request?${qp.toString()}`, {
          headers: { authorization: authHeader, accept: "application/json" },
        });
        const list = await r.json().catch(() => []);
        if (Array.isArray(list)) {
          orders = list.map((d) => ({
            id: String(d.id ?? ""),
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
          }));
        }
      } catch {
        // noop
      }
    }
    return ctx.render({ orders });
  },
};

export default function AccountOrdersRoute(
  props: PageProps<Data>,
) {
  const { orders } = props.data;
  return (
    <div class="mx-auto max-w-5xl p-6">
      <h1 class="mb-4 text-2xl font-bold">Meus Pedidos</h1>
      <div class="overflow-auto rounded-xl border border-base-200">
        <table class="min-w-full text-sm">
          <thead class="bg-base-200 text-left">
            <tr>
              <th class="px-3 py-2">ID</th>
              <th class="px-3 py-2">Pagamento</th>
              <th class="px-3 py-2">Execução</th>
              <th class="px-3 py-2">Valor</th>
              <th class="px-3 py-2">Criado</th>
              <th class="px-3 py-2">Ações</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  class="px-3 py-4 text-center text-base-content/60"
                >
                  Você ainda não possui pedidos.
                </td>
              </tr>
            )}
            {orders.map((it) => (
              <tr class="border-t border-base-200">
                <td class="px-3 py-2 font-mono text-xs">{it.id}</td>
                <td class="px-3 py-2">{paymentStatusPt(it.status)}</td>
                <td class="px-3 py-2">
                  {fulfillmentStatusPt(it.fulfillmentStatus)}
                </td>
                <td class="px-3 py-2">{formatBRL(it.amountCents)}</td>
                <td class="px-3 py-2">{formatDateTimeBR(it.createdAt)}</td>
                <td class="px-3 py-2">
                  <a
                    class="link"
                    href={`/account/orders/${encodeURIComponent(it.id)}`}
                  >
                    Ver detalhes
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
