import { createOrdersRepository } from "./data/repository/orders.repository.ts";
import { createOrdersViewModel } from "./presenter/viewmodel/orders.viewmodel.ts";
export type { OrdersViewModel } from "./presenter/model/orders.model.ts";

export const loadOrdersFeature = async (params: {
  q?: string;
  status?: string;
  fulfillmentStatus?: string;
  page?: number;
  pageSize?: number;
  orderId?: string;
}) => {
  const repo = createOrdersRepository();
  const vm = await createOrdersViewModel(repo, params);
  return { vm };
};
