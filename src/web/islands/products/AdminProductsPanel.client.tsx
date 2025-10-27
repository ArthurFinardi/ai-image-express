import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import ProductsTablePanel, {
  type ProductListItem,
} from "./ProductsTablePanel.client.tsx";
import ProductDetailsPanel, {
  type ProductDetail,
} from "./ProductDetailsPanel.client.tsx";

interface Props {
  initialItems?: ProductListItem[];
  initialSelectedId?: string;
  initialProduct?: ProductDetail | null;
}

export default function AdminProductsPanel(
  { initialItems = [], initialSelectedId, initialProduct = null }: Props,
) {
  const [items, setItems] = useState<ProductListItem[]>(initialItems);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    initialSelectedId,
  );
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const pollRef = useRef<number | null>(null);

  const fetchList = async (opts?: { silent?: boolean; query?: string }) => {
    const silent = opts?.silent ?? false;
    const query = (opts?.query ?? q).trim();
    if (!silent) setLoading(true);
    try {
      const qp = new URLSearchParams();
      if (query) qp.set("q", query);
      const res = await fetch(`/api/admin/products?${qp.toString()}`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const data = await res.json().catch(() => ({}));
      const list = (data?.items ?? []) as ProductListItem[];
      setItems(list);
    } catch {
      /* noop */
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    // initial auto-fetch when no SSR items
    if (!initialItems || initialItems.length === 0) {
      void fetchList({ silent: true });
    }
  }, []);

  // events integration
  useEffect(() => {
    const onSelect = (e: Event) => {
      const ev = e as CustomEvent<{ id?: string } | string>;
      const id = typeof ev.detail === "string"
        ? ev.detail
        : (ev.detail?.id ?? "");
      if (id) setSelectedId(id);
    };
    const onCreated = () => {
      setSelectedId(undefined);
      void fetchList({ silent: true });
    };
    const onUpdated = (e: Event) => {
      const ev = e as CustomEvent<
        { item?: ProductListItem } | Record<string, unknown>
      >;
      const detail = ev.detail as { item?: ProductListItem };
      const item = detail?.item;
      if (item && item.id) {
        setItems((arr) =>
          arr.map((x) => (x.id === item.id ? { ...x, ...item } : x))
        );
      } else {
        void fetchList({ silent: true });
      }
    };
    globalThis.addEventListener("products:select", onSelect as EventListener);
    globalThis.addEventListener("products:created", onCreated);
    globalThis.addEventListener("products:updated", onUpdated as EventListener);
    return () => {
      globalThis.removeEventListener(
        "products:select",
        onSelect as EventListener,
      );
      globalThis.removeEventListener("products:created", onCreated);
      globalThis.removeEventListener(
        "products:updated",
        onUpdated as EventListener,
      );
    };
  }, []);

  useEffect(() => {
    // optional lightweight polling for freshness when active
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(
      () => void fetchList({ silent: true }),
      15000,
    ) as unknown as number;
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [q]);

  const counts = useMemo(() => {
    const total = items.length;
    const active = items.filter((x) => x.active).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [items]);

  const onSearch = (val: string) => {
    const v = val ?? "";
    setQ(v);
    void fetchList({ silent: false, query: v });
    setSelectedId(undefined);
    try {
      globalThis.dispatchEvent(
        new CustomEvent("products:created", { detail: {} }),
      );
    } catch { /* noop */ }
  };

  const exportCsv = () => {
    const rows = [
      ["id", "title", "priceCents", "active", "createdAt"],
      ...items.map((
        p,
      ) => [
        p.id,
        p.title,
        String(p.priceCents),
        String(p.active),
        p.createdAt ?? "",
      ]),
    ];
    const csv = rows.map((r) =>
      r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")
    ).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `products-${Date.now()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div class="grid h-full w-full grid-cols-12 gap-4">
      {/* Coluna 1: Estatísticas + Filtros + Ferramentas */}
      <aside class="col-span-12 md:col-span-3 flex h-full flex-col border-r border-base-200">
        <div class="flex items-center justify-between p-3">
          <div class="text-sm font-semibold text-base-content/70">
            Estatísticas
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 px-3 pb-3 text-xs">
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Total</div>
            <div class="text-base-content font-semibold">{counts.total}</div>
          </div>
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Ativos</div>
            <div class="text-base-content font-semibold">{counts.active}</div>
          </div>
          <div class="col-span-2 rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Inativos</div>
            <div class="text-base-content font-semibold">{counts.inactive}</div>
          </div>
        </div>
        <div class="px-3 pb-2">
          <div class="mb-2 text-sm font-semibold text-base-content/70">
            Filtros
          </div>
          <label class="input input-bordered flex items-center gap-2">
            <span
              class="fa-solid fa-magnifying-glass text-base-content/60"
              aria-hidden="true"
            />
            <input
              type="text"
              class="grow"
              placeholder="Buscar por nome"
              value={q}
              onInput={(e) =>
                onSearch((e.currentTarget as HTMLInputElement).value)}
            />
          </label>
        </div>
        <div class="px-3 pb-3 mt-4 md:mt-6">
          <div class="mb-2 text-sm font-semibold text-base-content/70">
            Ferramentas
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={() => void fetchList({ silent: true })}
            >
              Recarregar
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={() => {
                setSelectedId(undefined);
                try {
                  globalThis.dispatchEvent(
                    new CustomEvent("products:created", { detail: {} }),
                  );
                } catch { /* noop */ }
              }}
            >
              Novo
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={exportCsv}
            >
              Exportar CSV
            </button>
          </div>
        </div>
      </aside>

      {/* Coluna 2: Lista */}
      <aside class="col-span-12 md:col-span-4 min-w-0 min-h-0 flex flex-col">
        <ProductsTablePanel items={items} selectedId={selectedId} />
        {loading && (
          <div class="mt-2 text-center text-xs text-base-content/60">
            Carregando...
          </div>
        )}
      </aside>

      {/* Coluna 3: Detalhes */}
      <aside class="col-span-12 md:col-span-5 min-w-0 min-h-0 flex flex-col">
        <ProductDetailsPanel initialProduct={initialProduct} />
      </aside>
    </div>
  );
}
