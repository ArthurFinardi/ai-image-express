import type { SupabaseClientProvider } from "../../../core/index.ts";
import {
  OrderRequestDatasource,
  OrderRequestRepository,
} from "../data/index.ts";
import {
  type IOrderRequestRepository,
  type OrderRequestService,
  OrderRequestServiceImpl,
} from "../domain/index.ts";
import {
  type IOrderRequestViewModel,
  OrderRequestViewModel,
} from "./order_request.viewmodel.ts";
import { createOrderRequestApi } from "./order_request.api.ts";

export interface OrderRequestModuleBindings {
  datasource: OrderRequestDatasource;
  repository: IOrderRequestRepository;
  service: OrderRequestService;
  viewModel: IOrderRequestViewModel;
  api: ReturnType<typeof createOrderRequestApi>;
}

export const createOrderRequestModule = (
  provider: SupabaseClientProvider,
): OrderRequestModuleBindings => {
  const datasource = new OrderRequestDatasource(provider);
  const repository: IOrderRequestRepository = new OrderRequestRepository(
    datasource,
  );
  const service: OrderRequestService = new OrderRequestServiceImpl(repository);
  const viewModel: IOrderRequestViewModel = new OrderRequestViewModel(service);
  const api = createOrderRequestApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createOrderRequestApi } from "./order_request.api.ts";
export { OrderRequestViewModel } from "./order_request.viewmodel.ts";
export type { IOrderRequestViewModel } from "./order_request.viewmodel.ts";
