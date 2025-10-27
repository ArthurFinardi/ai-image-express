import type { IProductsRepository } from "../repository/products.repository.ts";
import type {
  Product,
  ProductFilters,
  ProductListItem,
} from "../entities/product.entity.ts";

export interface IProductsService {
  list(filters: ProductFilters): Promise<ProductListItem[]>;
  getById(id: string): Promise<Product | null>;
  create(
    payload: {
      title: string;
      description?: string | null;
      priceCents: number;
      active?: boolean;
    },
  ): Promise<Product>;
  update(
    id: string,
    payload: Partial<
      {
        title: string;
        description?: string | null;
        priceCents: number;
        active: boolean;
      }
    >,
  ): Promise<Product>;
  toggleActive(id: string, active: boolean): Promise<void>;
}

export type ProductsServiceDeps = { repo: IProductsRepository };
