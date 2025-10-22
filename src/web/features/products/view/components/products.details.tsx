import type { Product } from "../../domain/entities/product.entity.ts";

export interface ProductsDetailsProps {
  product?: Product | null;
}

export const ProductsDetails = ({ product }: ProductsDetailsProps) => (
  <div class="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm">
    {product
      ? (
        <div class="space-y-4">
          <h2 class="text-sm font-semibold text-base-content/70">
            Detalhes do produto
          </h2>
          <div class="space-y-2 text-sm">
            <div>
              <span class="text-base-content/60">Nome:</span> {product.title}
            </div>
            <div>
              <span class="text-base-content/60">Descrição:</span>{" "}
              {product.description ?? "—"}
            </div>
            <div>
              <span class="text-base-content/60">Preço:</span> R${" "}
              {(product.priceCents / 100).toFixed(2)}
            </div>
            <div>
              <span class="text-base-content/60">Status:</span>{" "}
              {product.active ? "Ativo" : "Inativo"}
            </div>
          </div>
          <form
            method="post"
            action={`/home?section=products&product=${product.id}`}
            class="space-y-3"
          >
            <input type="hidden" name="action" value="products.update" />
            <input type="hidden" name="id" value={product.id} />
            <label class="form-control w-full">
              <span class="label-text text-base-content/80">Nome</span>
              <input
                class="input input-bordered w-full"
                type="text"
                name="title"
                defaultValue={product.title}
                required
              />
            </label>
            <label class="form-control w-full">
              <span class="label-text text-base-content/80">Descrição</span>
              <textarea
                class="textarea textarea-bordered w-full"
                name="description"
                rows={4}
                defaultValue={product.description ?? ""}
              />
            </label>
            <label class="form-control w-full">
              <span class="label-text text-base-content/80">Preço (R$)</span>
              <input
                class="input input-bordered w-full"
                type="number"
                name="price"
                step="0.01"
                defaultValue={(product.priceCents / 100).toFixed(2)}
                required
              />
            </label>
            <div class="flex items-center gap-3">
              <button class="btn btn-primary" type="submit">Salvar</button>
              <button
                type="button"
                class="btn"
                formMethod="post"
                name="action"
                value="products.toggle"
                formaction={`/home?section=products&product=${product.id}`}
              >
                {product.active ? "Desativar" : "Ativar"}
              </button>
            </div>
          </form>
        </div>
      )
      : (
        <div class="space-y-4">
          <h2 class="text-sm font-semibold text-base-content/70">
            Novo produto
          </h2>
          <form method="post" action="/home?section=products" class="space-y-3">
            <input type="hidden" name="action" value="products.create" />
            <label class="form-control w-full">
              <span class="label-text text-base-content/80">Nome</span>
              <input
                class="input input-bordered w-full"
                type="text"
                name="title"
                required
              />
            </label>
            <label class="form-control w-full">
              <span class="label-text text-base-content/80">Descrição</span>
              <textarea
                class="textarea textarea-bordered w-full"
                name="description"
                rows={4}
              />
            </label>
            <label class="form-control w-full">
              <span class="label-text text-base-content/80">Preço (R$)</span>
              <input
                class="input input-bordered w-full"
                type="number"
                name="price"
                step="0.01"
                required
              />
            </label>
            <div>
              <button class="btn btn-primary" type="submit">Adicionar</button>
            </div>
          </form>
        </div>
      )}
  </div>
);
