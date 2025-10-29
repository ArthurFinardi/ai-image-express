import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import ProductsTablePanel, {
  type ProductListItem,
} from "./ProductsTablePanel.client.tsx";
import ProductDetailsPanel, {
  type ProductDetail,
} from "./ProductDetailsPanel.client.tsx";
import FormCreate, { type FieldDef } from "../ui/form/FormCreate.client.tsx";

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
  const [_loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const pollRef = useRef<number | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "list">("list");
  const [listRefreshing, setListRefreshing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editData, setEditData] = useState<ProductDetail | null>(null);
  const editInitialValues = useMemo(() => {
    if (!editData) return undefined;
    return {
      title: editData.title,
      description: editData.description ?? "",
      price: (editData.priceCents / 100).toFixed(2),
    } as Record<string, unknown>;
  }, [editData?.id]);
  const [filterActive, setFilterActive] = useState(false);
  const [filterInactive, setFilterInactive] = useState(false);
  const searchTimerRef = useRef<number | null>(null);
  const selectedItem = useMemo(
    () => (selectedId ? items.find((x) => x.id === selectedId) : undefined),
    [items, selectedId],
  );
  const addFields = useMemo<FieldDef[]>(() => ([
    { name: "title", label: "Nome", type: "text", required: true },
    { name: "description", label: "Descrição", type: "textarea" },
    {
      name: "price",
      label: "Preço (R$)",
      type: "number",
      required: true,
      parse: (v) => Number(v ?? 0),
      inputProps: { step: "0.01" },
    },
  ] as const), []);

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
      try {
        globalThis.dispatchEvent(new CustomEvent("products:refreshed"));
      } catch { /* noop */ }
    }
  };

  useEffect(() => {
    // initial auto-fetch when no SSR items
    if (!initialItems || initialItems.length === 0) {
      setListRefreshing(true);
      void fetchList({ silent: true });
    }
  }, []);

  // manter indicador de refresh na list view
  useEffect(() => {
    const onRefreshed = () => setListRefreshing(false);
    globalThis.addEventListener("products:refreshed", onRefreshed);
    return () =>
      globalThis.removeEventListener("products:refreshed", onRefreshed);
  }, []);

  // refresh externo da listagem (sem limpar seleção)
  useEffect(() => {
    const onRefresh = () => {
      setListRefreshing(true);
      void fetchList({ silent: true });
    };
    globalThis.addEventListener("products:refresh", onRefresh);
    return () => globalThis.removeEventListener("products:refresh", onRefresh);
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

  const itemsSortedByRecent = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const at = Date.parse(String(a.createdAt ?? 0));
      const bt = Date.parse(String(b.createdAt ?? 0));
      return (Number.isNaN(bt) ? 0 : bt) - (Number.isNaN(at) ? 0 : at);
    });
    return copy;
  }, [items]);

  const itemsFiltered = useMemo(() => {
    if (
      (filterActive && filterInactive) || (!filterActive && !filterInactive)
    ) {
      return itemsSortedByRecent;
    }
    return itemsSortedByRecent.filter((it) =>
      filterActive ? it.active : filterInactive ? !it.active : true
    );
  }, [itemsSortedByRecent, filterActive, filterInactive]);

  const onSearch = (val: string) => {
    const v = val ?? "";
    setQ(v);
    setSelectedId(undefined);
    // debounce para evitar múltiplos requests e flicker
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setListRefreshing(true);
    searchTimerRef.current = setTimeout(() => {
      void fetchList({ silent: true, query: v });
    }, 300) as unknown as number;
  };

  const refreshList = () => {
    setListRefreshing(true);
    try {
      globalThis.dispatchEvent(new CustomEvent("products:refresh"));
    } catch { /* noop */ }
  };

  const toggleSelectedActive = async (active: boolean) => {
    const id = selectedId;
    if (!id) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/products/${id}/toggle`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({ active }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const item = (data?.item ?? null) as
          | ({
            id: string;
            title: string;
            priceCents: number;
            active: boolean;
            createdAt?: string;
            description?: string | null;
          })
          | null;
        if (item && item.id) {
          setItems((arr) =>
            arr.map((x) => (x.id === item.id ? { ...x, ...item } : x))
          );
          try {
            globalThis.dispatchEvent(
              new CustomEvent("products:updated", { detail: { item } }),
            );
          } catch { /* noop */ }
        } else {
          void fetchList({ silent: true });
        }
      }
    } catch {
      /* noop */
    } finally {
      setLoading(false);
    }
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
        <div class="px-3 pb-2 mt-4 md:mt-6">
          <div class="mb-2 text-sm font-semibold text-base-content/70">
            Filtros
          </div>
          <div class="mb-2">
            <input
              type="text"
              class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
              placeholder="Buscar por nome"
              value={q}
              onInput={(e) =>
                onSearch((e.currentTarget as HTMLInputElement).value)}
            />
          </div>
          <div class="flex items-center gap-2 text-xs text-base-content/70">
            <label class="flex items-center gap-1">
              <input
                type="checkbox"
                checked={filterActive}
                onChange={(e) =>
                  setFilterActive(
                    (e.currentTarget as HTMLInputElement).checked,
                  )}
              />
              Ativos
            </label>
            <label class="flex items-center gap-1">
              <input
                type="checkbox"
                checked={filterInactive}
                onChange={(e) =>
                  setFilterInactive(
                    (e.currentTarget as HTMLInputElement).checked,
                  )}
              />
              Inativos
            </label>
          </div>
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
              onClick={() =>
                setViewMode((m) => (m === "table" ? "list" : "table"))}
              title={viewMode === "table"
                ? "Visualizar em Lista"
                : "Visualizar em Tabela"}
            >
              {viewMode === "table" ? "Lista" : "Tabela"}
            </button>
            <span class="mx-1 h-4 w-px bg-base-300" />
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
              disabled={!selectedId}
              onClick={async () => {
                if (!selectedId) return;
                setEditOpen(true);
                setEditLoading(true);
                setEditData(null);
                try {
                  const res = await fetch(
                    `/api/admin/products/${encodeURIComponent(selectedId)}`,
                    {
                      method: "GET",
                      credentials: "include",
                      headers: { Accept: "application/json" },
                    },
                  );
                  const data = await res.json().catch(() => ({}));
                  if (res.ok && data?.item) {
                    setEditData(data.item as ProductDetail);
                  }
                } catch {
                  /* noop */
                } finally {
                  setEditLoading(false);
                }
              }}
              title="Editar produto selecionado"
            >
              Editar
            </button>
            <span class="mx-1 h-4 w-px bg-base-300" />
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
              disabled={!selectedItem || selectedItem.active === true}
              onClick={() => void toggleSelectedActive(true)}
              title="Ativar produto selecionado"
            >
              Ativar
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
              disabled={!selectedItem || selectedItem.active === false}
              onClick={() => void toggleSelectedActive(false)}
              title="Desativar produto selecionado"
            >
              Desativar
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={exportCsv}
            >
              Exportar CSV
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={() => setAddOpen(true)}
              title="Adicionar novo produto"
            >
              Adicionar
            </button>
          </div>
        </div>
      </aside>

      {/* Coluna 2: Lista | Tabela */}
      <aside class="col-span-12 md:col-span-4 min-w-0 min-h-0 flex flex-col border-r border-base-200">
        {viewMode === "table" && (
          <ProductsTablePanel
            items={itemsFiltered}
            selectedId={selectedId}
            filterActive={filterActive}
            filterInactive={filterInactive}
          />
        )}
        {viewMode === "list" && (
          <div class="flex h-full min-h-0 flex-col">
            {/* Header */}
            <div class="sticky top-0 z-10 flex items-center justify-between border-b border-base-200 bg-base-100 p-3">
              <div class="text-sm font-semibold text-base-content/70">
                Produtos
              </div>
              <button
                type="button"
                class="h-9 w-9 rounded-lg text-base-content/70 hover:bg-base-200"
                title="Recarregar"
                onClick={refreshList}
              >
                <span
                  class={`fa-solid fa-rotate-right ${
                    listRefreshing ? "fa-spin" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
            {/* Content */}
            <div class="flex-1 min-h-0 overflow-auto p-3">
              {itemsFiltered.length === 0 && (
                <div class="px-2 py-2 text-sm">Nenhum produto</div>
              )}
              <ul class="space-y-2">
                {itemsFiltered.map((it) => (
                  <li>
                    <button
                      type="button"
                      class={`w-full rounded-lg border px-3 py-2 text-left hover:bg-base-200 ${
                        selectedId === it.id
                          ? "border-base-300 bg-base-200/60"
                          : "border-base-200 bg-base-100"
                      }`}
                      onClick={() => {
                        setSelectedId(it.id);
                        try {
                          globalThis.dispatchEvent(
                            new CustomEvent("products:select", {
                              detail: { id: it.id },
                            }),
                          );
                        } catch { /* noop */ }
                      }}
                    >
                      <div class="flex items-center justify-between gap-2">
                        <div class="min-w-0 flex items-center gap-2">
                          <span
                            class={`inline-block h-2.5 w-2.5 rounded-full ${
                              it.active ? "bg-green-500" : "bg-red-500"
                            }`}
                            aria-hidden="true"
                          />
                          <div class="min-w-0">
                            <div
                              class="line-clamp-1 text-[15px] font-medium"
                              style={{
                                color: "#3B3B3B",
                                fontFamily: "'Roboto', sans-serif",
                              }}
                            >
                              {it.title}
                            </div>
                            <div class="mt-0.5 line-clamp-1 text-xs text-base-content/60">
                              {it.description ?? ""}
                            </div>
                          </div>
                        </div>
                        <div class="ml-2 whitespace-nowrap text-xs text-base-content/60">
                          R$ {(it.priceCents / 100).toFixed(2)}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {/* Footer */}
            <div class="sticky bottom-0 z-10 flex items-center justify-end border-t border-base-200 bg-base-100 p-3 text-xs">
              <div class="text-base-content/70">
                Produtos encontrados {itemsFiltered.length}
              </div>
            </div>
          </div>
        )}
        {/* Loading visual apenas no ícone do header; sem texto no rodapé */}
      </aside>

      {/* Modal: Adicionar produto */}
      {addOpen && (
        <div
          class="fixed inset-0 z-50 flex items-start justify-center bg-black/40"
          onClick={() => setAddOpen(false)}
        >
          <div
            class="mt-24 w-full max-w-xl rounded-xl border border-base-200 bg-base-100 p-4 text-base-content shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between pb-2">
              <div class="text-sm font-semibold">Adicionar produto</div>
              <button
                type="button"
                class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200 hover:text-base-content"
                aria-label="Fechar"
                onClick={() => setAddOpen(false)}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div class="space-y-3 py-2">
              <FormCreate
                action="/api/admin/products"
                headers={{ Accept: "application/json" }}
                submitLabel="Adicionar"
                successEvent="products:created"
                encode="json"
                actionsInline
                actionsClass="justify-end"
                onSuccess={() => setAddOpen(false)}
                fields={addFields}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar produto */}
      {editOpen && (
        <div
          class="fixed inset-0 z-50 flex items-start justify-center bg-black/40"
          onClick={() => setEditOpen(false)}
        >
          <div
            class="mt-24 w-full max-w-xl rounded-xl border border-base-200 bg-base-100 p-4 text-base-content shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between pb-2">
              <div class="text-sm font-semibold">Editar produto</div>
              <button
                type="button"
                class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200 hover:text-base-content"
                aria-label="Fechar"
                onClick={() => setEditOpen(false)}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div class="space-y-3 py-2">
              {editLoading && (
                <div class="flex min-h-[120px] items-center justify-center">
                  <span
                    class="fa-solid fa-spinner fa-spin text-xl text-base-content/60"
                    aria-hidden="true"
                  />
                </div>
              )}
              {!editLoading && editData && (
                <FormCreate
                  action={`/api/admin/products/${editData.id}`}
                  method="PATCH"
                  headers={{ Accept: "application/json" }}
                  submitLabel="Salvar"
                  successEvent="products:updated"
                  encode="json"
                  actionsInline
                  actionsClass="justify-end"
                  onSuccess={(data) => {
                    try {
                      const item =
                        (data as { item?: ProductDetail | null })?.item ?? null;
                      if (item) {
                        setItems((arr) =>
                          arr.map((
                            x,
                          ) => (x.id === item.id ? { ...x, ...item } : x))
                        );
                      }
                    } catch { /* noop */ }
                    setEditOpen(false);
                  }}
                  initialValues={editInitialValues}
                  fields={addFields}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Coluna 3: Detalhes */}
      <aside class="col-span-12 md:col-span-5 min-w-0 min-h-0 flex flex-col">
        <ProductDetailsPanel initialProduct={initialProduct} />
      </aside>
    </div>
  );
}
