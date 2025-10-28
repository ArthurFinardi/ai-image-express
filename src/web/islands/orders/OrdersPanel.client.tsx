import { useEffect, useMemo, useState } from "preact/hooks";

type Counter = { status: string; total: number };
type Item = {
  id: string;
  status: string;
  fulfillmentStatus?: string | null;
  amountCents: number;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

interface Props {
  initialItems: Item[];
  initialCounters: Counter[];
  initialQ?: string;
  initialStatus?: string;
  initialFulfillmentStatus?: string;
  initialPage?: number;
  initialPageSize?: number;
  initialSelectedId?: string;
  initialDetail?: {
    order: Item & { dueAt?: string | null; progress?: number | null };
    items: Array<{
      id: string;
      title: string;
      quantity: number;
      unitPriceCents: number;
      totalPriceCents: number;
      active: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
    logs?: Array<{
      id: string;
      level: string;
      source: string;
      message: string;
      createdAt: string;
    }>;
  } | null;
}

export default function OrdersPanel(
  {
    initialItems,
    initialCounters,
    initialQ = "",
    initialStatus = "",
    initialFulfillmentStatus = "",
    initialPage = 1,
    initialPageSize = 10,
    initialSelectedId,
    initialDetail = null,
  }: Props,
) {
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState(initialStatus);
  const [fstatus, setFstatus] = useState(initialFulfillmentStatus);
  const [page] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [items] = useState<Item[]>(initialItems);
  const [_counters] = useState<Counter[]>(initialCounters);
  const [selectedId] = useState<string | undefined>(initialSelectedId);
  const detail = initialDetail;

  const stats = useMemo(() => {
    const total = items.length;
    const paid = items.reduce((n, it) => n + (it.status === "paid" ? 1 : 0), 0);
    const pending = items.reduce(
      (n, it) => n + (it.status === "pending_payment" ? 1 : 0),
      0,
    );
    return { total, paid, pending };
  }, [items]);

  const totalShown = items.length;

  const applyFilters = (
    next?: Partial<
      {
        q: string;
        status: string;
        fstatus: string;
        page: number;
        pageSize: number;
      }
    >,
  ) => {
    const url = new URL(globalThis.location.href);
    url.searchParams.set("section", "orders");
    const nq = next?.q ?? q;
    const ns = next?.status ?? status;
    const nf = next?.fstatus ?? fstatus;
    const np = next?.page ?? page;
    const nps = next?.pageSize ?? pageSize;
    if (nq && nq.trim()) url.searchParams.set("q", nq.trim());
    else url.searchParams.delete("q");
    if (ns && ns.trim()) url.searchParams.set("status", ns.trim());
    else url.searchParams.delete("status");
    if (nf && nf.trim()) url.searchParams.set("fulfillmentStatus", nf.trim());
    else url.searchParams.delete("fulfillmentStatus");
    url.searchParams.set("page", String(np));
    url.searchParams.set("pageSize", String(nps));
    globalThis.location.assign(url);
  };

  // Realtime updates via SSE: refresh list on order.updated
  useEffect(() => {
    try {
      const es = new EventSource("/api/admin/orders/stream");
      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as { type?: string };
          if (
            typeof data?.type === "string" && data.type.startsWith("order.")
          ) {
            applyFilters();
          }
        } catch { /* noop */ }
      };
      return () => es.close();
    } catch {
      // noop
    }
  }, []);

  return (
    <div class="flex h-full w-full">
      <aside class="hidden md:flex md:w-64 shrink-0 flex-col border-r border-base-200 p-4 gap-4">
        <div>
          <div class="text-sm font-semibold text-base-content/70">
            Estatísticas
          </div>
          <div class="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div class="rounded-lg border border-base-200 p-2">
              <div class="text-base-content/60">Total</div>
              <div class="text-base-content font-semibold">{stats.total}</div>
            </div>
            <div class="rounded-lg border border-base-200 p-2">
              <div class="text-base-content/60">Pagos</div>
              <div class="text-base-content font-semibold">{stats.paid}</div>
            </div>
            <div class="col-span-2 rounded-lg border border-base-200 p-2">
              <div class="text-base-content/60">Pendentes</div>
              <div class="text-base-content font-semibold">{stats.pending}</div>
            </div>
          </div>
        </div>
        <div>
          <div class="text-sm font-semibold text-base-content/70">Filtros</div>
          <div class="mt-2 flex flex-col gap-2 text-sm">
            <input
              type="text"
              class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
              placeholder="Buscar por ID ou notas"
              value={q}
              onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") applyFilters({ q });
              }}
            />
            <select
              class="rounded-md border border-base-300 bg-base-100 px-2 py-2"
              value={status}
              onChange={(e) =>
                setStatus((e.currentTarget as HTMLSelectElement).value)}
            >
              <option value="">Status (pagamento)</option>
              <option value="pending_payment">pending_payment</option>
              <option value="paid">paid</option>
              <option value="canceled">canceled</option>
              <option value="failed">failed</option>
              <option value="refunded">refunded</option>
            </select>
            <select
              class="rounded-md border border-base-300 bg-base-100 px-2 py-2"
              value={fstatus}
              onChange={(e) =>
                setFstatus((e.currentTarget as HTMLSelectElement).value)}
            >
              <option value="">Fulfillment</option>
              <option value="queued">queued</option>
              <option value="processing">processing</option>
              <option value="waiting_customer">waiting_customer</option>
              <option value="qa">qa</option>
              <option value="delivered">delivered</option>
              <option value="completed">completed</option>
              <option value="canceled">canceled</option>
            </select>
            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-md border border-base-300 px-3 py-2 text-sm hover:bg-base-200"
                onClick={() => applyFilters({ q, status, fstatus, page: 1 })}
              >
                Aplicar
              </button>
              <button
                type="button"
                class="rounded-md border border-base-300 px-3 py-2 text-sm hover:bg-base-200"
                onClick={() => {
                  setQ("");
                  setStatus("");
                  setFstatus("");
                  applyFilters({ q: "", status: "", fstatus: "", page: 1 });
                }}
              >
                Limpar
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main class="flex-1 min-w-0 p-4">
        <div class="mb-3 flex items-center justify-between">
          <div class="text-sm text-base-content/60">
            Mostrando {totalShown} itens
          </div>
          <div class="flex items-center gap-2">
            <select
              class="rounded-md border border-base-300 bg-base-100 px-2 py-2 text-sm"
              value={String(pageSize)}
              onChange={(e) => {
                const v = Number((e.currentTarget as HTMLSelectElement).value);
                setPageSize(v);
                applyFilters({ pageSize: v, page: 1 });
              }}
            >
              {[10, 20, 50, 100].map((n) => (
                <option value={n}>{n}/página</option>
              ))}
            </select>
            <button
              type="button"
              class="rounded-md border border-base-300 px-3 py-2 text-sm hover:bg-base-200"
              onClick={() => applyFilters()}
              title="Recarregar"
            >
              Recarregar
            </button>
          </div>
        </div>

        <div class="overflow-auto rounded-xl border border-base-200">
          <table class="min-w-full text-sm">
            <thead class="bg-base-200 text-left">
              <tr>
                <th class="px-3 py-2">ID</th>
                <th class="px-3 py-2">Pagamento</th>
                <th class="px-3 py-2">Fulfillment</th>
                <th class="px-3 py-2">Valor (R$)</th>
                <th class="px-3 py-2">Criado</th>
                <th class="px-3 py-2">Atualizado</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    class="px-3 py-4 text-center text-base-content/60"
                  >
                    Nenhum pedido encontrado
                  </td>
                </tr>
              )}
              {items.map((it) => (
                <tr
                  class={`border-t border-base-200 hover:bg-base-200/50 cursor-pointer ${
                    selectedId === it.id ? "bg-base-200/40" : ""
                  }`}
                  onClick={() => {
                    const url = new URL(globalThis.location.href);
                    url.searchParams.set("section", "orders");
                    url.searchParams.set("orderId", it.id);
                    globalThis.location.assign(url);
                  }}
                >
                  <td class="px-3 py-2 font-mono text-xs">{it.id}</td>
                  <td class="px-3 py-2">{it.status}</td>
                  <td class="px-3 py-2">{it.fulfillmentStatus ?? "-"}</td>
                  <td class="px-3 py-2">{(it.amountCents / 100).toFixed(2)}</td>
                  <td class="px-3 py-2">
                    {new Date(it.createdAt).toLocaleString()}
                  </td>
                  <td class="px-3 py-2">
                    {new Date(it.updatedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {detail && (
          <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section class="rounded-xl border border-base-200 bg-base-100 p-4 lg:col-span-1">
              <div class="text-sm font-semibold text-base-content/70 mb-2">
                Detalhes do Pedido
              </div>
              <div class="text-xs text-base-content/70">ID</div>
              <div class="font-mono text-xs">{detail.order.id}</div>
              <div class="mt-2 text-xs text-base-content/70">Pagamento</div>
              <div>{detail.order.status}</div>
              <div class="mt-2 text-xs text-base-content/70">Fulfillment</div>
              <div>{detail.order.fulfillmentStatus ?? "-"}</div>
              <div class="mt-2 text-xs text-base-content/70">SLA (dueAt)</div>
              <div
                class={`${
                  detail.order.dueAt &&
                    new Date(detail.order.dueAt).getTime() < Date.now() &&
                    detail.order.fulfillmentStatus !== "completed"
                    ? "text-red-600"
                    : ""
                }`}
              >
                {detail.order.dueAt
                  ? new Date(detail.order.dueAt).toLocaleString()
                  : "-"}
              </div>
              <div class="mt-2 text-xs text-base-content/70">Progresso</div>
              <div class="w-full h-2 bg-base-200 rounded">
                <div
                  class="h-2 bg-primary rounded"
                  style={{
                    width: `${
                      Math.max(0, Math.min(100, detail.order.progress ?? 0))
                    }%`,
                  }}
                />
              </div>
              <div class="mt-2 text-xs text-base-content/70">Valor</div>
              <div>R$ {(detail.order.amountCents / 100).toFixed(2)}</div>
              <div class="mt-2 text-xs text-base-content/70">Criado</div>
              <div>{new Date(detail.order.createdAt).toLocaleString()}</div>
              <div class="mt-2 text-xs text-base-content/70">Atualizado</div>
              <div>{new Date(detail.order.updatedAt).toLocaleString()}</div>
              {detail.order.notes && (
                <>
                  <div class="mt-2 text-xs text-base-content/70">Notas</div>
                  <div class="whitespace-pre-wrap text-sm">
                    {detail.order.notes}
                  </div>
                </>
              )}
            </section>
            <section class="rounded-xl border border-base-200 bg-base-100 p-4 lg:col-span-2">
              <div class="text-sm font-semibold text-base-content/70 mb-2">
                Itens do Pedido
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
                    {detail.items.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          class="px-3 py-4 text-center text-base-content/60"
                        >
                          Nenhum item
                        </td>
                      </tr>
                    )}
                    {detail.items.map((it) => (
                      <tr class="border-t border-base-200">
                        <td class="px-3 py-2">{it.title}</td>
                        <td class="px-3 py-2">{it.quantity}</td>
                        <td class="px-3 py-2">
                          {(it.unitPriceCents / 100).toFixed(2)}
                        </td>
                        <td class="px-3 py-2">
                          {(it.totalPriceCents / 100).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section class="rounded-xl border border-base-200 bg-base-100 p-4 lg:col-span-3">
              <div class="text-sm font-semibold text-base-content/70 mb-2">
                Timeline
              </div>
              <ul class="space-y-2 text-sm">
                {(!detail.logs || detail.logs.length === 0) && (
                  <li class="text-base-content/60">Sem eventos</li>
                )}
                {detail.logs &&
                  detail.logs.map((log) => (
                    <li class="rounded-lg border border-base-200 p-2">
                      <div class="flex items-center justify-between">
                        <div class="font-mono text-xs text-base-content/70">
                          {new Date(log.createdAt).toLocaleString()}
                        </div>
                        <span class="text-xs uppercase text-base-content/60">
                          {log.level}
                        </span>
                      </div>
                      <div class="mt-1 font-medium">{log.message}</div>
                    </li>
                  ))}
              </ul>
            </section>
          </div>
        )}

        <div class="mt-3 flex items-center justify-end gap-2 text-sm">
          <button
            type="button"
            class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => applyFilters({ page: Math.max(1, page - 1) })}
          >
            Página anterior
          </button>
          <div class="px-2">Página {page}</div>
          <button
            type="button"
            class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
            onClick={() => applyFilters({ page: page + 1 })}
          >
            Próxima página
          </button>
        </div>
      </main>
    </div>
  );
}
