import type { ProductsViewModel } from "../products.model.ts";
import ProductDetailsPanel from "../../../../islands/products/ProductDetailsPanel.client.tsx";
import ProductsTablePanel from "../../../../islands/products/ProductsTablePanel.client.tsx";

// Layout: formulário/detalhes à esquerda; tabela à direita.
export const ProductsPanel = ({ items, selected }: ProductsViewModel) => (
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
    <div class="lg:col-span-1">
      <ProductDetailsPanel initialProduct={selected ?? null} />
    </div>
    <div class="lg:col-span-2">
      <ProductsTablePanel items={items as any} selectedId={selected?.id} />
    </div>
  </div>
);
