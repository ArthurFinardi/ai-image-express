import type { OrdersViewModel } from "../model/orders.model.ts";
import type {
  IOrdersRepository,
  OrdersFilters,
} from "../../domain/repository/orders.repository.ts";

export const createOrdersViewModel = async (
  repo: IOrdersRepository,
  params: OrdersFilters & { orderId?: string },
): Promise<OrdersViewModel> => {
  const page = Math.max(1, Number(params.page ?? 1));
  const pageSize = Math.min(100, Math.max(5, Number(params.pageSize ?? 10)));
  const q = (params.q ?? "").toString().trim() || undefined;
  const status = params.status ? String(params.status) : undefined;
  const fulfillmentStatus = params.fulfillmentStatus
    ? String(params.fulfillmentStatus)
    : undefined;
  const [items, countersRaw] = await Promise.all([
    repo.list({ q, status, fulfillmentStatus, page, pageSize }),
    repo.counters(),
  ]);
  const counters = countersRaw.map((c) => ({
    status: c.status,
    total: c.totalOrders,
  }));
  let selectedId: string | undefined = undefined;
  let detail: OrdersViewModel["detail"] = null;
  if (params.orderId) {
    const order = await repo.getById(params.orderId);
    if (order) {
      const [detItems, logs] = await Promise.all([
        repo.getItemsByOrder(order.id),
        repo.logsForOrder(order.id),
      ]);
      selectedId = order.id;
      detail = { order, items: detItems, logs };
    }
  }
  return {
    q,
    status,
    fulfillmentStatus,
    page,
    pageSize,
    items,
    counters,
    selectedId,
    detail,
  };
};
