import { useEffect, useState } from "preact/hooks";

export interface ProductDetail {
  id: string;
  title: string;
  description?: string | null;
  priceCents: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductDetailsPanelProps {
  initialProduct?: ProductDetail | null;
}

export default function ProductDetailsPanel(
  { initialProduct = null }: ProductDetailsPanelProps,
) {
  const [product, setProduct] = useState<ProductDetail | null>(initialProduct);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Escuta seleção vinda da tabela
  useEffect(() => {
    const handler = async (e: Event) => {
      const ev = e as CustomEvent;
      const id = String(ev.detail?.id ?? ev.detail);
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/admin/products/${encodeURIComponent(id)}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            credentials: "include",
          },
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            String(data?.message || data?.error || "Falha ao carregar"),
          );
        }
        setProduct(data.item as ProductDetail);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Falha inesperada");
      } finally {
        setLoading(false);
      }
    };
    globalThis.addEventListener("products:select", handler);
    return () => globalThis.removeEventListener("products:select", handler);
  }, []);

  // Quando um novo produto for criado, mantemos modo criação
  useEffect(() => {
    const onCreated = () => setProduct(null);
    globalThis.addEventListener("products:created", onCreated);
    return () => globalThis.removeEventListener("products:created", onCreated);
  }, []);

  // no helpers needed for now

  return (
    <div class="flex-1 min-h-0 px-4 py-3">
      <div class="mx-auto max-w-3xl h-full flex flex-col">
        {loading && (
          <div class="flex min-h-[240px] items-center justify-center">
            <span
              class="fa-solid fa-spinner fa-spin text-2xl text-base-content/60"
              aria-hidden="true"
            />
          </div>
        )}
        {!loading && error && (
          <div class="mb-3 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
            {error}
          </div>
        )}
        {!loading && !product && (
          <div class="m-auto text-base-content/60">Selecione um produto</div>
        )}
        {!loading && product && (
          <>
            {/* Header sticky */}
            <div class="sticky top-0 z-10 bg-base-100 border-b border-base-200 pb-2">
              <div class="flex items-center justify-between">
                <div class="text-lg font-semibold">{product.title}</div>
                <div class="text-xs text-base-content/60">
                  {product.createdAt
                    ? new Date(product.createdAt).toLocaleString()
                    : ""}
                </div>
              </div>
            </div>
            {/* Body with portlets */}
            <div class="flex-1 overflow-auto">
              <div class="grid grid-cols-2 gap-3 py-3 text-sm">
                <div class="rounded-lg border border-base-200 p-3">
                  <div class="text-base-content/60">Preço</div>
                  <div class="text-base-content">
                    R$ {(product.priceCents / 100).toFixed(2)}
                  </div>
                </div>
                <div class="rounded-lg border border-base-200 p-3">
                  <div class="text-base-content/60">Status</div>
                  <div class="flex items-center gap-2 text-base-content">
                    <span
                      class={`inline-block h-2.5 w-2.5 rounded-full ${
                        product.active ? "bg-green-500" : "bg-red-500"
                      }`}
                      aria-hidden="true"
                    />
                    <span>{product.active ? "Ativo" : "Inativo"}</span>
                  </div>
                </div>
                <div class="rounded-lg border border-base-200 p-3 col-span-2">
                  <div class="mb-1 text-sm font-semibold text-base-content/70">
                    Descrição
                  </div>
                  <div class="text-base-content whitespace-pre-wrap">
                    {product.description ?? "—"}
                  </div>
                </div>
                <div class="rounded-lg border border-base-200 p-3 col-span-2">
                  <div class="text-base-content/60">ID</div>
                  <div class="text-base-content break-all">{product.id}</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
