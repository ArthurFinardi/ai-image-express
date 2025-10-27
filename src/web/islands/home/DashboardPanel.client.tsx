import { useEffect, useMemo, useState } from "preact/hooks";
import { useAuth } from "../../features/auth/presenter/hooks/useAuth.client.ts";

type DashboardData = {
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

const centsToBRL = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format((cents || 0) / 100);

export default function DashboardPanel() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [period, setPeriod] = useState("30d");

  const roles = useMemo(() => new Set(data?.roles ?? user?.roles ?? []), [
    data,
    user,
  ]);
  const can = (r: string) => roles.has("system") || roles.has(r);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/dashboard?period=${period}`, {
          credentials: "include",
        });
        const d = await res.json().catch(() => null);
        if (d) setData(d as DashboardData);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [period]);

  const orders = data?.orders;
  const topProducts = data?.products?.topByRevenue ?? [];
  const topCustomers = data?.customers?.topByOrders ?? [];
  const openConvs = data?.service?.openConversations ?? [];
  const ai = (data as unknown as {
    ai?: { messages: number; conversations: number; avgResponseSecs: number };
  })?.ai;

  const kpis = [
    can("orders") && orders
      ? {
        label: "Pedidos",
        value: String(orders.total ?? 0),
        icon: "fa-solid fa-receipt",
      }
      : null,
    can("orders") && orders
      ? {
        label: "Abertos",
        value: String(orders.open ?? 0),
        icon: "fa-regular fa-folder-open",
      }
      : null,
    can("orders") && orders
      ? {
        label: "Pendentes",
        value: String(orders.pending ?? 0),
        icon: "fa-regular fa-clock",
      }
      : null,
    can("orders") && orders
      ? {
        label: "Fechados",
        value: String(orders.closed ?? 0),
        icon: "fa-regular fa-circle-check",
      }
      : null,
    can("orders") && orders
      ? {
        label: "Receita",
        value: centsToBRL(orders.revenueCents || 0),
        icon: "fa-solid fa-coins",
      }
      : null,
    can("orders") && orders
      ? {
        label: "Ticket médio",
        value: centsToBRL(orders.avgTicketCents || 0),
        icon: "fa-solid fa-ticket",
      }
      : null,
  ].filter(Boolean) as Array<{ label: string; value: string; icon: string }>;

  return (
    <section class="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm h-full">
      {/* Filtros do dashboard */}
      <div class="mb-3 flex items-center gap-2 text-xs text-base-content/70">
        <span>Período:</span>
        <select
          class="rounded-md border border-base-300 bg-base-100 px-2 py-1"
          value={period}
          onChange={(e) =>
            setPeriod((e.currentTarget as HTMLSelectElement).value)}
        >
          <option value="1h">1 hora</option>
          <option value="1d">1 dia</option>
          <option value="7d">7 dias</option>
          <option value="30d">30 dias</option>
          <option value="90d">90 dias</option>
        </select>
      </div>

      {loading && <div class="text-base-content/60">Carregando...</div>}

      {!loading && (
        <div class="grid grid-cols-12 gap-4">
          {/* KPIs: 6 cards, 2 col cada */}
          {kpis.map((k) => (
            <div
              key={k.label}
              class="col-span-12 sm:col-span-6 lg:col-span-2 rounded-xl border border-base-200 bg-base-100 p-4"
            >
              <div class="flex items-center justify-between">
                <div class="text-xs text-base-content/60">{k.label}</div>
                <span
                  class={`${k.icon} text-base-content/50`}
                  aria-hidden="true"
                />
              </div>
              <div class="mt-1 text-2xl font-bold">{k.value}</div>
            </div>
          ))}

          {/* Gráficos: 2 blocos 6/6 */}
          {can("orders") && orders && (
            <div class="col-span-12 lg:col-span-6 rounded-xl border border-base-200 bg-base-100 p-4">
              <div class="mb-2 text-sm font-semibold text-base-content/70">
                Pedidos por status
              </div>
              <BarChart
                items={[
                  {
                    label: "Abertos",
                    value: orders.open || 0,
                    color: "#60a5fa",
                  },
                  {
                    label: "Pendentes",
                    value: orders.pending || 0,
                    color: "#fbbf24",
                  },
                  {
                    label: "Fechados",
                    value: orders.closed || 0,
                    color: "#34d399",
                  },
                ]}
              />
            </div>
          )}
          {can("product") && topProducts.length > 0 && (
            <div class="col-span-12 lg:col-span-6 rounded-xl border border-base-200 bg-base-100 p-4">
              <div class="mb-2 text-sm font-semibold text-base-content/70">
                Top produtos por receita
              </div>
              <BarChart
                items={topProducts.map((p) => ({
                  label: p.title,
                  value: p.revenueCents,
                  color: "#93c5fd",
                  tooltip: `${p.title} — ${centsToBRL(p.revenueCents)}`,
                }))}
              />
            </div>
          )}

          {/* Listas: 4/4/4 */}
          {can("orders") && orders && (
            <div class="col-span-12 lg:col-span-4 rounded-xl border border-base-200 bg-base-100 p-4">
              <div class="mb-2 text-sm font-semibold text-base-content/70">
                Pedidos (Resumo)
              </div>
              <ul class="space-y-2 text-sm">
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Total</span>
                  <span class="font-semibold">{orders.total}</span>
                </li>
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Abertos</span>
                  <span class="font-semibold">{orders.open}</span>
                </li>
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Pendentes</span>
                  <span class="font-semibold">{orders.pending}</span>
                </li>
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Fechados</span>
                  <span class="font-semibold">{orders.closed}</span>
                </li>
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Receita</span>
                  <span class="font-semibold">
                    {centsToBRL(orders.revenueCents)}
                  </span>
                </li>
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Ticket médio</span>
                  <span class="font-semibold">
                    {centsToBRL(orders.avgTicketCents)}
                  </span>
                </li>
              </ul>
            </div>
          )}

          {can("product") && (
            <div class="col-span-12 lg:col-span-4 rounded-xl border border-base-200 bg-base-100 p-4">
              <div class="mb-2 text-sm font-semibold text-base-content/70">
                Top Produtos
              </div>
              {topProducts.length === 0 && (
                <div class="rounded-lg border border-dashed border-base-200 p-4 text-base-content/60">
                  Sem dados de produtos.
                </div>
              )}
              {topProducts.length > 0 && (
                <ul class="space-y-2">
                  {topProducts.map((p) => (
                    <li
                      key={p.id}
                      class="flex items-center justify-between rounded-lg border border-base-200 bg-base-100 p-3"
                    >
                      <div class="min-w-0">
                        <div class="line-clamp-1 text-sm font-medium">
                          {p.title}
                        </div>
                        <div class="text-xs text-base-content/60">
                          {p.totalOrders} pedidos
                        </div>
                      </div>
                      <div class="ml-2 whitespace-nowrap text-sm font-semibold">
                        {centsToBRL(p.revenueCents)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {(can("service") && openConvs.length > 0) && (
            <div class="col-span-12 lg:col-span-4 rounded-xl border border-base-200 bg-base-100 p-4">
              <div class="mb-2 text-sm font-semibold text-base-content/70">
                Atendimentos abertos
              </div>
              <ul class="space-y-2">
                {openConvs.map((c) => (
                  <li
                    key={c.id}
                    class="rounded-lg border border-base-200 bg-base-100 p-3"
                  >
                    <div class="line-clamp-1 text-sm font-medium">
                      {c.title || "Sem título"}
                    </div>
                    <div class="text-xs text-base-content/60">
                      {c.lastMessageAt
                        ? new Date(c.lastMessageAt).toLocaleString()
                        : (c.createdAt
                          ? new Date(c.createdAt).toLocaleString()
                          : "")}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(can("user") && topCustomers.length > 0) && (
            <div class="col-span-12 lg:col-span-4 rounded-xl border border-base-200 bg-base-100 p-4">
              <div class="mb-2 text-sm font-semibold text-base-content/70">
                Top clientes por pedidos
              </div>
              <ul class="space-y-2">
                {topCustomers.map((c) => (
                  <li
                    key={c.id}
                    class="flex items-center justify-between rounded-lg border border-base-200 bg-base-100 p-3"
                  >
                    <div class="min-w-0">
                      <div class="line-clamp-1 text-sm font-medium">
                        {c.name || c.email || "Cliente"}
                      </div>
                      <div class="text-xs text-base-content/60">{c.email}</div>
                    </div>
                    <div class="ml-2 whitespace-nowrap text-xs text-base-content/70">
                      {c.totalOrders} pedidos
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Painel de Agentes de AI */}
          {(roles.has("system") && ai) && (
            <div class="col-span-12 lg:col-span-4 rounded-xl border border-base-200 bg-base-100 p-4">
              <div class="mb-2 text-sm font-semibold text-base-content/70">
                Agentes de AI
              </div>
              <ul class="space-y-2 text-sm">
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Mensagens da AI</span>
                  <span class="font-semibold">{ai.messages}</span>
                </li>
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">Conversas atendidas</span>
                  <span class="font-semibold">{ai.conversations}</span>
                </li>
                <li class="flex items-center justify-between">
                  <span class="text-base-content/60">
                    Tempo médio de resposta
                  </span>
                  <span class="font-semibold">{ai.avgResponseSecs}s</span>
                </li>
              </ul>
              <div class="mt-2 text-xs text-base-content/60">
                Período aplicado ao painel.
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function BarChart(
  { items }: {
    items: Array<
      { label: string; value: number; color?: string; tooltip?: string }
    >;
  },
) {
  const max = Math.max(1, ...items.map((i) => i.value || 0));
  return (
    <div class="space-y-2">
      {items.map((i) => (
        <div key={i.label} class="flex items-center gap-2">
          <div
            class="w-28 shrink-0 truncate text-xs text-base-content/70"
            title={i.label}
          >
            {i.label}
          </div>
          <div class="flex-1 rounded-full bg-base-200">
            <div
              class="h-3 rounded-full"
              title={i.tooltip ?? `${i.label}: ${i.value}`}
              style={{
                width: `${Math.round((i.value / max) * 100)}%`,
                backgroundColor: i.color ?? "#60a5fa",
              }}
            />
          </div>
          <div class="w-16 shrink-0 text-right text-xs text-base-content/70">
            {i.value}
          </div>
        </div>
      ))}
    </div>
  );
}
