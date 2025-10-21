import { createProductsRepository } from "./data/products.repository.ts";
import { ProductsService } from "./domain/products.service.ts";
import { createProductsViewModel } from "./view/products.viewmodel.ts";
import { ProductsPanel } from "./view/components/products.panel.tsx";
export type { ProductsViewModel } from "./view/products.model.ts";

export const loadProductsFeature = async (params: {
  q?: string;
  page?: number;
  pageSize?: number;
  product?: string;
}) => {
  const repo = createProductsRepository();
  const service = new ProductsService(repo);
  const vm = await createProductsViewModel(service, params);
  return { ProductsPanel, vm };
};

export { ProductsPanel };
