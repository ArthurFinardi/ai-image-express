import type {
  FulfillmentStatus,
  OrderListItem,
  OrderStatus,
} from "../../domain/entities/order.entity.ts";

export interface OrdersViewModel {
  q?: string;
  status?: OrderStatus | string;
  fulfillmentStatus?: FulfillmentStatus | string;
  page: number;
  pageSize: number;
  items: OrderListItem[];
  counters: Array<{ status: string; total: number }>;
  selectedId?: string;
  detail?: {
    order: OrderListItem;
    items: Array<{
      id: string;
      title: string;
      quantity: number;
      unitPriceCents: number;
      totalPriceCents: number;
      active: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
    logs?: Array<{
      id: string;
      level: string;
      source: string;
      message: string;
      createdAt: string;
      meta: Record<string, unknown> | null;
    }>;
  } | null;
}
