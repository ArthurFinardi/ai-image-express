import type { AppError, Result } from "../../../../core/index.ts";
import type {
  CreateOrderTimelineRequest,
  OrderTimeline,
} from "../entities/order_timeline.ts";

export interface IOrderTimelineRepository {
  byOrder(
    orderId: string,
    opts?: { limit?: number; from?: string },
  ): Promise<Result<OrderTimeline[], AppError>>;
  create(
    payload: CreateOrderTimelineRequest,
  ): Promise<Result<OrderTimeline, AppError>>;
}
