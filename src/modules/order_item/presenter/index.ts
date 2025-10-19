import type { SupabaseClientProvider } from "../../../core/index.ts";
import { OrderItemDatasource, OrderItemRepository } from "../data/index.ts";
import {
  type IOrderItemRepository,
  type OrderItemService,
  OrderItemServiceImpl,
} from "../domain/index.ts";
import {
  type IOrderItemViewModel,
  OrderItemViewModel,
} from "./order_item.viewmodel.ts";
import { createOrderItemApi } from "./order_item.api.ts";

export interface OrderItemModuleBindings {
  datasource: OrderItemDatasource;
  repository: IOrderItemRepository;
  service: OrderItemService;
  viewModel: IOrderItemViewModel;
  api: ReturnType<typeof createOrderItemApi>;
}

export const createOrderItemModule = (
  provider: SupabaseClientProvider,
): OrderItemModuleBindings => {
  const datasource = new OrderItemDatasource(provider);
  const repository: IOrderItemRepository = new OrderItemRepository(datasource);
  const service: OrderItemService = new OrderItemServiceImpl(repository);
  const viewModel: IOrderItemViewModel = new OrderItemViewModel(service);
  const api = createOrderItemApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createOrderItemApi } from "./order_item.api.ts";
export { OrderItemViewModel } from "./order_item.viewmodel.ts";
export type { IOrderItemViewModel } from "./order_item.viewmodel.ts";
