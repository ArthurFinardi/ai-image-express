import type { SupabaseClientProvider } from "../../../core/index.ts";
import {
  ProductSummaryDatasource,
  ProductSummaryRepository,
} from "../data/index.ts";
import {
  type IProductSummaryRepository,
  type ProductSummaryService,
  ProductSummaryServiceImpl,
} from "../domain/index.ts";
import {
  type IProductSummaryViewModel,
  ProductSummaryViewModel,
} from "./product_summary.viewmodel.ts";
import { createProductSummaryApi } from "./product_summary.api.ts";

export interface ProductSummaryModuleBindings {
  datasource: ProductSummaryDatasource;
  repository: IProductSummaryRepository;
  service: ProductSummaryService;
  viewModel: IProductSummaryViewModel;
  api: ReturnType<typeof createProductSummaryApi>;
}

export const createProductSummaryModule = (
  provider: SupabaseClientProvider,
): ProductSummaryModuleBindings => {
  const datasource = new ProductSummaryDatasource(provider);
  const repository: IProductSummaryRepository = new ProductSummaryRepository(
    datasource,
  );
  const service: ProductSummaryService = new ProductSummaryServiceImpl(
    repository,
  );
  const viewModel: IProductSummaryViewModel = new ProductSummaryViewModel(
    service,
  );
  const api = createProductSummaryApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createProductSummaryApi } from "./product_summary.api.ts";
export { ProductSummaryViewModel } from "./product_summary.viewmodel.ts";
export type { IProductSummaryViewModel } from "./product_summary.viewmodel.ts";
