import type { SupabaseClientProvider } from "../../../core/index.ts";
import { CustomerDatasource, CustomerRepository } from "../data/index.ts";
import {
  type CustomerService,
  CustomerServiceImpl,
  type ICustomerRepository,
} from "../domain/index.ts";
import {
  CustomerViewModel,
  type ICustomerViewModel,
} from "./customer.viewmodel.ts";
import { createCustomerApi } from "./customer.api.ts";

export interface CustomerModuleBindings {
  datasource: CustomerDatasource;
  repository: ICustomerRepository;
  service: CustomerService;
  viewModel: ICustomerViewModel;
  api: ReturnType<typeof createCustomerApi>;
}

export const createCustomerModule = (
  provider: SupabaseClientProvider,
): CustomerModuleBindings => {
  const datasource = new CustomerDatasource(provider);
  const repository: ICustomerRepository = new CustomerRepository(datasource);
  const service: CustomerService = new CustomerServiceImpl(repository);
  const viewModel: ICustomerViewModel = new CustomerViewModel(service);
  const api = createCustomerApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createCustomerApi } from "./customer.api.ts";
export { CustomerViewModel } from "./customer.viewmodel.ts";
export type { ICustomerViewModel } from "./customer.viewmodel.ts";
