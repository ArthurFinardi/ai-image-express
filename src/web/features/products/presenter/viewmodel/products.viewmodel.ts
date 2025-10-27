import type { ProductsViewModel } from "../model/products.model.ts";
import type { IProductsService } from "../../domain/services/products.service.ts";

export interface ProductsParams {
  q?: string;
  page?: number;
  pageSize?: number;
  product?: string;
}

export const createProductsViewModel = async (
  service: IProductsService,
  params: ProductsParams,
): Promise<ProductsViewModel> => {
  const page = Math.max(1, Number(params.page ?? 1));
  const pageSize = Math.min(100, Math.max(5, Number(params.pageSize ?? 10)));
  const q = (params.q ?? "").toString().trim() || undefined;
  const [items, selected] = await Promise.all([
    service.list({ q, page, pageSize }),
    params.product ? service.getById(params.product) : Promise.resolve(null),
  ]);
  return { q, page, pageSize, items, selected };
};
