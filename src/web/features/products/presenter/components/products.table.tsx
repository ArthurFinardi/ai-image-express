import type { ProductListItem } from "../../domain/entities/product.entity.ts";

export interface ProductsTableProps {
  items: ProductListItem[];
  selectedId?: string;
}

export const ProductsTable = ({ items, selectedId }: ProductsTableProps) => (
  <div class="rounded-2xl border border-base-200 bg-base-100 p-0 shadow-sm max-w-3xl overflow-hidden">
    <table class="table">
      <thead>
        <tr>
          <th>Nome</th>
          <th>Preço</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {items.map((p) => (
          <tr class={selectedId === p.id ? "bg-base-200/50" : ""}>
            <td>
              <a class="link" href={`/home?section=products&product=${p.id}`}>
                {p.title}
              </a>
            </td>
            <td>R$ {(p.priceCents / 100).toFixed(2)}</td>
            <td>
              <span class={p.active ? "text-success" : "text-error"}>
                {p.active ? "Ativo" : "Inativo"}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
