import type { SupabaseClientProvider } from "../../../core/index.ts";
import {
  OrderCountersDatasource,
  OrderCountersRepository,
} from "../data/index.ts";
import {
  type IOrderCountersRepository,
  type OrderCountersService,
  OrderCountersServiceImpl,
} from "../domain/index.ts";
import {
  type IOrderCountersViewModel,
  OrderCountersViewModel,
} from "./order_counters.viewmodel.ts";
import { createOrderCountersApi } from "./order_counters.api.ts";

export interface OrderCountersModuleBindings {
  datasource: OrderCountersDatasource;
  repository: IOrderCountersRepository;
  service: OrderCountersService;
  viewModel: IOrderCountersViewModel;
  api: ReturnType<typeof createOrderCountersApi>;
}

export const createOrderCountersModule = (
  provider: SupabaseClientProvider,
): OrderCountersModuleBindings => {
  const datasource = new OrderCountersDatasource(provider);
  const repository: IOrderCountersRepository = new OrderCountersRepository(
    datasource,
  );
  const service: OrderCountersService = new OrderCountersServiceImpl(
    repository,
  );
  const viewModel: IOrderCountersViewModel = new OrderCountersViewModel(
    service,
  );
  const api = createOrderCountersApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createOrderCountersApi } from "./order_counters.api.ts";
export { OrderCountersViewModel } from "./order_counters.viewmodel.ts";
export type { IOrderCountersViewModel } from "./order_counters.viewmodel.ts";
