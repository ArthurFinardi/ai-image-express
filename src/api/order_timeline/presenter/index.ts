import type { SupabaseClientProvider } from "../../../core/index.ts";
import { OrderTimelineDatasource } from "../data/datasource/order_timeline.datasource.ts";
import { OrderTimelineRepository } from "../data/repositories/order_timeline.repository.ts";
import {
  type IOrderTimelineViewModel,
  OrderTimelineViewModel,
} from "./order_timeline.viewmodel.ts";
import { createOrderTimelineApi } from "./order_timeline.api.ts";

export interface OrderTimelineModuleBindings {
  datasource: OrderTimelineDatasource;
  repository: OrderTimelineRepository;
  viewModel: IOrderTimelineViewModel;
  api: ReturnType<typeof createOrderTimelineApi>;
}

export const createOrderTimelineModule = (
  provider: SupabaseClientProvider,
): OrderTimelineModuleBindings => {
  const datasource = new OrderTimelineDatasource(provider);
  const repository = new OrderTimelineRepository(datasource);
  const viewModel: IOrderTimelineViewModel = new OrderTimelineViewModel(
    repository,
  );
  const api = createOrderTimelineApi(viewModel);

  return { datasource, repository, viewModel, api };
};

export { createOrderTimelineApi } from "./order_timeline.api.ts";
export { OrderTimelineViewModel } from "./order_timeline.viewmodel.ts";
export type { IOrderTimelineViewModel } from "./order_timeline.viewmodel.ts";
