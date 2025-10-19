import type { SupabaseClientProvider } from "../../../core/index.ts";
import {
  CustomerSummaryDatasource,
  CustomerSummaryRepository,
} from "../data/index.ts";
import {
  type CustomerSummaryService,
  CustomerSummaryServiceImpl,
  type ICustomerSummaryRepository,
} from "../domain/index.ts";
import {
  CustomerSummaryViewModel,
  type ICustomerSummaryViewModel,
} from "./customer_summary.viewmodel.ts";
import { createCustomerSummaryApi } from "./customer_summary.api.ts";

export interface CustomerSummaryModuleBindings {
  datasource: CustomerSummaryDatasource;
  repository: ICustomerSummaryRepository;
  service: CustomerSummaryService;
  viewModel: ICustomerSummaryViewModel;
  api: ReturnType<typeof createCustomerSummaryApi>;
}

export const createCustomerSummaryModule = (
  provider: SupabaseClientProvider,
): CustomerSummaryModuleBindings => {
  const datasource = new CustomerSummaryDatasource(provider);
  const repository: ICustomerSummaryRepository = new CustomerSummaryRepository(
    datasource,
  );
  const service: CustomerSummaryService = new CustomerSummaryServiceImpl(
    repository,
  );
  const viewModel: ICustomerSummaryViewModel = new CustomerSummaryViewModel(
    service,
  );
  const api = createCustomerSummaryApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createCustomerSummaryApi } from "./customer_summary.api.ts";
export { CustomerSummaryViewModel } from "./customer_summary.viewmodel.ts";
export type { ICustomerSummaryViewModel } from "./customer_summary.viewmodel.ts";
