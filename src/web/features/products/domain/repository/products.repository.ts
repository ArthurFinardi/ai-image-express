import type {
  Product,
  ProductFilters,
  ProductListItem,
} from "../entities/product.entity.ts";

export interface IProductsRepository {
  list(filters: ProductFilters): Promise<ProductListItem[]>;
  getById(id: string): Promise<Product | null>;
  create(
    payload: Omit<Product, "id" | "createdAt" | "updatedAt">,
  ): Promise<Product>;
  update(id: string, payload: Partial<Omit<Product, "id">>): Promise<Product>;
  toggleActive(id: string, active: boolean): Promise<void>;
}
