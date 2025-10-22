import { useEffect, useState } from "preact/hooks";
import FormCreate from "../ui/form/FormCreate.client.tsx";

export interface ProductDetail {
  id: string;
  title: string;
  description?: string | null;
  priceCents: number;
  active: boolean;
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
        const url = new URL(globalThis.location.href);
        url.searchParams.set("section", "products");
        url.searchParams.set("product", id);
        const res = await fetch(url.toString(), {
          method: "GET",
          headers: { Accept: "application/json" },
          credentials: "include",
        });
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

  const priceToInput = (cents: number) => (cents / 100).toFixed(2);

  return (
    <div class="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm">
      {loading && (
        <div class="flex min-h-[240px] items-center justify-center">
          <span
            class="fa-solid fa-spinner fa-spin text-2xl text-base-content/60"
            aria-hidden="true"
          />
        </div>
      )}
      {error && (
        <div class="mb-3 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          {error}
        </div>
      )}
      {!loading && !product
        ? (
          <div class="space-y-4">
            <h2 class="text-sm font-semibold text-base-content/70">
              Adicionar produto
            </h2>
            <FormCreate
              action="/home?section=products"
              headers={{ Accept: "application/json" }}
              submitLabel="Adicionar"
              successEvent="products:created"
              fields={[
                {
                  name: "action",
                  label: "",
                  type: "hidden",
                  defaultValue: "products.create",
                },
                { name: "title", label: "Nome", type: "text", required: true },
                { name: "description", label: "Descrição", type: "textarea" },
                {
                  name: "price",
                  label: "Preço (R$)",
                  type: "number",
                  required: true,
                  inputProps: { step: "0.01" },
                },
              ]}
            />
          </div>
        )
        : (!loading && product)
        ? (
          <div class="space-y-4">
            <h2 class="text-sm font-semibold text-base-content/70">
              Detalhes do produto
            </h2>
            <FormCreate
              action={`/home?section=products&product=${product.id}`}
              headers={{ Accept: "application/json" }}
              submitLabel="Salvar"
              resetOnSuccess={false}
              successEvent="products:updated"
              onSuccess={(data) => {
                try {
                  const item =
                    (data as { item?: ProductDetail | null })?.item ??
                      undefined;
                  if (item) setProduct(item);
                } catch {
                  /* noop */
                }
              }}
              actionsInline
              extraActions={
                <button
                  type="button"
                  class="btn"
                  onClick={async () => {
                    setLoading(true);
                    setError(null);
                    try {
                      const fd = new FormData();
                      fd.set("action", "products.toggle");
                      fd.set("id", product.id);
                      const res = await fetch(
                        `/home?section=products&product=${product.id}`,
                        {
                          method: "POST",
                          credentials: "include",
                          headers: { Accept: "application/json" },
                          body: fd,
                        },
                      );
                      const data = await res.json();
                      if (!res.ok) {
                        throw new Error(
                          String(data?.message || data?.error || "Falha"),
                        );
                      }
                      const item = (data as { item?: ProductDetail | null })
                        ?.item ?? undefined;
                      if (item) {
                        setProduct(item);
                        try {
                          globalThis.dispatchEvent(
                            new CustomEvent("products:updated", {
                              detail: { item },
                            }),
                          );
                        } catch {
                          /* noop */
                        }
                      }
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "Falha inesperada",
                      );
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  {product.active ? "Desativar" : "Ativar"}
                </button>
              }
              fields={[
                {
                  name: "action",
                  label: "",
                  type: "hidden",
                  defaultValue: "products.update",
                },
                {
                  name: "id",
                  label: "",
                  type: "hidden",
                  defaultValue: product.id,
                },
                {
                  name: "title",
                  label: "Nome",
                  type: "text",
                  required: true,
                  defaultValue: product.title,
                },
                {
                  name: "description",
                  label: "Descrição",
                  type: "textarea",
                  defaultValue: product.description ?? "",
                },
                {
                  name: "price",
                  label: "Preço (R$)",
                  type: "number",
                  required: true,
                  defaultValue: priceToInput(product.priceCents),
                  inputProps: { step: "0.01" },
                },
              ]}
            />
          </div>
        )
        : null}
    </div>
  );
}
