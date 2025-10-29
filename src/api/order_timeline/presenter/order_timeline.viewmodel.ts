import { type AppError, type Result } from "../../../core/index.ts";
import type { IOrderTimelineRepository } from "../domain/repositories/IOrderTimeline.repository.ts";
import type {
  CreateOrderTimelineRequest,
  OrderTimeline,
} from "../domain/entities/order_timeline.ts";

export interface IOrderTimelineViewModel {
  byOrder(
    orderId: string,
    opts?: { limit?: number; from?: string },
  ): Promise<Result<OrderTimeline[], AppError>>;
  create(
    payload: CreateOrderTimelineRequest,
  ): Promise<Result<OrderTimeline, AppError>>;
}

export class OrderTimelineViewModel implements IOrderTimelineViewModel {
  constructor(private readonly repo: IOrderTimelineRepository) {}

  byOrder(orderId: string, opts?: { limit?: number; from?: string }) {
    return this.repo.byOrder(orderId, opts);
  }

  create(payload: CreateOrderTimelineRequest) {
    return this.repo.create(payload);
  }
}
