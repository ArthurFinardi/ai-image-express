import type { SupabaseClientProvider } from "../../../core/index.ts";
import { ProductDatasource, ProductRepository } from "../data/index.ts";
import {
  type IProductRepository,
  type ProductService,
  ProductServiceImpl,
} from "../domain/index.ts";
import {
  type IProductViewModel,
  ProductViewModel,
} from "./product.viewmodel.ts";
import { createProductApi } from "./product.api.ts";

export interface ProductModuleBindings {
  datasource: ProductDatasource;
  repository: IProductRepository;
  service: ProductService;
  viewModel: IProductViewModel;
  api: ReturnType<typeof createProductApi>;
}

export const createProductModule = (
  provider: SupabaseClientProvider,
): ProductModuleBindings => {
  const datasource = new ProductDatasource(provider);
  const repository: IProductRepository = new ProductRepository(datasource);
  const service: ProductService = new ProductServiceImpl(repository);
  const viewModel: IProductViewModel = new ProductViewModel(service);
  const api = createProductApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createProductApi } from "./product.api.ts";
export { ProductViewModel } from "./product.viewmodel.ts";
export type { IProductViewModel } from "./product.viewmodel.ts";
