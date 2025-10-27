import { createProductsRepository } from "./data/repository/products.repository.ts";
import { ProductsService } from "./domain/services/products.service.impl.ts";
import { createProductsViewModel } from "./presenter/viewmodel/products.viewmodel.ts";
import { ProductsPanel } from "./presenter/components/products.panel.tsx";
export type { ProductsViewModel } from "./presenter/model/products.model.ts";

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
