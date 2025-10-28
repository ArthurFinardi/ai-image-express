export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "canceled"
  | "failed"
  | "refunded";

export type FulfillmentStatus =
  | "queued"
  | "processing"
  | "waiting_customer"
  | "qa"
  | "delivered"
  | "completed"
  | "canceled";

export interface OrderListItem {
  id: string;
  status: OrderStatus;
  fulfillmentStatus?: FulfillmentStatus | null;
  amountCents: number;
  notes?: string | null;
  dueAt?: string | null;
  progress?: number | null;
  createdAt: string;
  updatedAt: string;
}
