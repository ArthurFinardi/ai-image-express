import type {
  Product,
  ProductListItem,
} from "../../domain/entities/product.entity.ts";

export interface ProductsViewModel {
  q?: string;
  page: number;
  pageSize: number;
  items: ProductListItem[];
  selected?: Product | null;
}
