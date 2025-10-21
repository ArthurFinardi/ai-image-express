import type { ProductsViewModel } from "../products.model.ts";
import { ProductsTable } from "./products.table.tsx";
import { ProductsDetails } from "./products.details.tsx";

export const ProductsPanel = ({ items, selected }: ProductsViewModel) => (
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
    <div class="xl:col-span-2">
      <ProductsTable items={items} selectedId={selected?.id} />
    </div>
    <div class="xl:col-span-1">
      <ProductsDetails product={selected ?? null} />
    </div>
  </div>
);
