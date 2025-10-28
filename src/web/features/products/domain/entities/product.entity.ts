export interface Product {
  id: string;
  title: string;
  description?: string | null;
  priceCents: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductListItem {
  id: string;
  title: string;
  description?: string | null;
  priceCents: number;
  active: boolean;
  createdAt?: string;
}

export type ProductSort = "name" | "price" | "createdAt";
export type SortOrder = "asc" | "desc";

export interface ProductFilters {
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: ProductSort;
  order?: SortOrder;
}
