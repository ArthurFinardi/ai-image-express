import type {
  FulfillmentStatus,
  OrderListItem,
  OrderStatus,
} from "../entities/order.entity.ts";

export interface OrdersFilters {
  q?: string;
  status?: OrderStatus | string;
  fulfillmentStatus?: FulfillmentStatus | string;
  page?: number;
  pageSize?: number;
}

export interface OrderCounterItem {
  status: string;
  totalOrders: number;
}

export interface OrderLogItem {
  id: string;
  level: "info" | "error" | "warn" | "debug" | string;
  source: string;
  message: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface IOrdersRepository {
  list(params: OrdersFilters): Promise<OrderListItem[]>;
  counters(): Promise<OrderCounterItem[]>;
  getById(id: string): Promise<OrderListItem | null>;
  getItemsByOrder(orderId: string): Promise<
    Array<{
      id: string;
      title: string;
      quantity: number;
      unitPriceCents: number;
      totalPriceCents: number;
      active: boolean;
      createdAt: string;
      updatedAt: string;
    }>
  >;
  logsForOrder(orderId: string): Promise<OrderLogItem[]>;
}
