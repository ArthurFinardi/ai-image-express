import { useEffect, useMemo, useState } from "preact/hooks";
import DataTable from "../ui/table/DataTable.client.tsx";
import type { ColumnDef } from "../ui/table/DataTable.client.tsx";

export interface ProductListItem {
  id: string;
  title: string;
  description?: string | null;
  priceCents: number;
  active: boolean;
  createdAt?: string;
}

export interface ProductsTablePanelProps {
  items: ProductListItem[];
  selectedId?: string;
  filterActive?: boolean;
  filterInactive?: boolean;
}

export default function ProductsTablePanel(
  { items, selectedId, filterActive = false, filterInactive = false }:
    ProductsTablePanelProps,
) {
  const [allRows, setAllRows] = useState<ProductListItem[]>(items);
  const [rows, setRows] = useState<ProductListItem[]>(items);
  const [selected, setSelected] = useState<string | undefined>(selectedId);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sortKey, setSortKey] = useState<string | undefined>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 50;

  useEffect(() => {
    setAllRows(items);
    setPage(1);
    setRows(items);
  }, [items]);

  // Fetch inicial quando não houver items providos pelo SSR
  useEffect(() => {
    if ((items?.length ?? 0) === 0) {
      (async () => {
        setLoading(true);
        setRefreshing(true);
        try {
          const res = await fetch(`/api/admin/products`, {
            method: "GET",
            headers: { Accept: "application/json" },
            credentials: "include",
          });
          const data = await res.json().catch(() => ({}));
          const list = (data?.items ?? []) as ProductListItem[];
          setAllRows(list);
          setPage(1);
          setSelected(undefined);
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // também observar evento global de refresh para encerrar spin
  useEffect(() => {
    const onRefreshed = () => setRefreshing(false);
    globalThis.addEventListener("products:refreshed", onRefreshed);
    return () =>
      globalThis.removeEventListener("products:refreshed", onRefreshed);
  }, []);

  // Controla estado do botão de refresh via evento global
  useEffect(() => {
    const onRefreshed = () => setRefreshing(false);
    globalThis.addEventListener("products:refreshed", onRefreshed);
    return () =>
      globalThis.removeEventListener("products:refreshed", onRefreshed);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const ev = e as CustomEvent;
      const item = (ev.detail && (ev.detail.item || ev.detail)) as
        | Partial<ProductListItem>
        | undefined;
      if (!item || !item.id) return;
      setAllRows((r) => [
        {
          id: String(item.id),
          title: String(item.title ?? ""),
          priceCents: Number(item.priceCents ?? 0),
          active: Boolean(item.active ?? true),
        },
        ...r,
      ]);
      setPage(1);
    };
    globalThis.addEventListener("products:created", handler);
    return () => globalThis.removeEventListener("products:created", handler);
  }, []);

  // Atualiza linha na tabela quando produto for editado/ativado
  useEffect(() => {
    const handler = (e: Event) => {
      const ev = e as CustomEvent;
      const item = (ev.detail && (ev.detail.item || ev.detail)) as
        | Partial<ProductListItem>
        | undefined;
      if (!item || !item.id) return;
      setAllRows((r) =>
        r.map((row) =>
          row.id === String(item.id)
            ? {
              id: String(item.id),
              title: String(item.title ?? row.title),
              priceCents: item.priceCents != null
                ? Number(item.priceCents)
                : row.priceCents,
              active: item.active != null ? Boolean(item.active) : row.active,
              createdAt: item.createdAt ?? row.createdAt,
            }
            : row
        )
      );
    };
    globalThis.addEventListener("products:updated", handler);
    return () => globalThis.removeEventListener("products:updated", handler);
  }, []);

  const columns: ColumnDef<ProductListItem>[] = [
    {
      id: "id",
      header: "ID",
      /* sem ordenação */ renderCell: (_row, idx) => <strong>{idx + 1}</strong>,
      width: 64,
    },
    { id: "title", header: "Nome", key: "title", sortable: true },
    {
      id: "price",
      header: "Preço",
      sortable: true,
      accessor: (row: ProductListItem) =>
        `R$ ${(row.priceCents / 100).toFixed(2)}`,
    },
    {
      id: "createdAt",
      header: "Criado em",
      sortable: true,
      accessor: (row: ProductListItem) => formatBrDate(row.createdAt),
    },
    {
      header: "Status",
      accessor: (row: ProductListItem) => row.active ? "Ativo" : "Inativo",
    },
  ] as const;

  const select = (id: string) => {
    setSelected(id);
    try {
      globalThis.dispatchEvent(
        new CustomEvent("products:select", { detail: { id } }),
      );
    } catch {
      /* noop */
    }
  };

  const onSortChange = (col: ColumnDef<ProductListItem>) => {
    const key = col.id as string | undefined;
    if (!key) return;
    setSortKey(key);
    const nextOrder = sortOrder === "asc" ? "desc" : "asc";
    setSortOrder(nextOrder);
  };

  const onRefreshClick = () => {
    setRefreshing(true);
    try {
      globalThis.dispatchEvent(new CustomEvent("products:refresh"));
    } catch { /* noop */ }
  };

  // Ordenação + paginação derivadas
  const baseRows = useMemo(() => {
    if (
      (filterActive && filterInactive) || (!filterActive && !filterInactive)
    ) {
      return allRows;
    }
    return allRows.filter((it) =>
      filterActive ? it.active : filterInactive ? !it.active : true
    );
  }, [allRows, filterActive, filterInactive]);
  const sorted = useMemo(() => sortRows(baseRows, sortKey ?? "id", sortOrder), [
    baseRows,
    sortKey,
    sortOrder,
  ]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const start = (page - 1) * pageSize;
  const paged = sorted.slice(start, start + pageSize);
  useEffect(() => setRows(paged), [paged]);

  return (
    <div class="flex h-full min-h-0 flex-col">
      {/* Header (sticky) */}
      <div class="sticky top-0 z-10 flex items-center justify-between border-b border-base-200 bg-base-100 p-3">
        <div class="text-sm font-semibold text-base-content/70">Produtos</div>
        <button
          type="button"
          class="h-9 w-9 rounded-lg text-base-content/70 hover:bg-base-200"
          title="Recarregar"
          onClick={onRefreshClick}
        >
          <span
            class={`fa-solid fa-rotate-right ${refreshing ? "fa-spin" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>
      {/* Content */}
      <div class="flex-1 min-h-0 overflow-auto px-3 pb-3">
        <DataTable<ProductListItem>
          rows={rows}
          rowKey={(r) => r.id}
          columns={columns}
          selectedId={selected}
          onRowClick={(row) => select(row.id)}
          class="w-full"
          loading={loading}
          sortKey={sortKey}
          sortOrder={sortOrder}
          onSortChange={onSortChange}
        />
        {pageCount > 1 && (
          <div class="mt-2 flex items-center justify-center gap-2">
            <button
              type="button"
              class="btn btn-square"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Página anterior"
              title="Página anterior"
            >
              <span class="fa-solid fa-chevron-left" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="btn btn-square"
              disabled={page >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              aria-label="Próxima página"
              title="Próxima página"
            >
              <span class="fa-solid fa-chevron-right" aria-hidden="true" />
            </button>
          </div>
        )}
        <div class="pt-1 text-center text-xs text-base-content/60">
          Página {page} de {pageCount}
        </div>
      </div>
      {/* Footer (sticky) */}
      <div class="sticky bottom-0 z-10 flex items-center justify-end border-t border-base-200 bg-base-100 p-3 text-xs">
        <div class="text-base-content/70">
          Produtos encontrados {sorted.length}
        </div>
      </div>
    </div>
  );
}

function sortRows(
  rows: ProductListItem[],
  key: string,
  order: "asc" | "desc",
): ProductListItem[] {
  const copy = [...rows];
  copy.sort((a, b) => {
    let va: number | string = "";
    let vb: number | string = "";
    if (key === "price") {
      va = a.priceCents;
      vb = b.priceCents;
    } else if (key === "createdAt") {
      va = new Date(a.createdAt ?? 0).getTime();
      vb = new Date(b.createdAt ?? 0).getTime();
    } else if (key === "title") {
      va = (a.title ?? "").toLowerCase();
      vb = (b.title ?? "").toLowerCase();
    }
    if (va < vb) return order === "asc" ? -1 : 1;
    if (va > vb) return order === "asc" ? 1 : -1;
    return 0;
  });
  return copy;
}

function formatBrDate(value: unknown): string {
  if (!value) return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}
