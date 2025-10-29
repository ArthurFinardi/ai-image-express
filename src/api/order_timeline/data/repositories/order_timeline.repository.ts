import { type AppError, type Result, result } from "../../../../core/index.ts";
import type { IOrderTimelineRepository } from "../../domain/repositories/IOrderTimeline.repository.ts";
import {
  type CreateOrderTimelineRequest,
  OrderTimeline,
} from "../../domain/entities/order_timeline.ts";
import {
  OrderTimelineDatasource,
} from "../datasource/order_timeline.datasource.ts";
import { OrderTimelineModel } from "../model/order_timeline.model.ts";

export class OrderTimelineRepository implements IOrderTimelineRepository {
  constructor(private readonly datasource: OrderTimelineDatasource) {}

  async byOrder(
    orderId: string,
    opts?: { limit?: number; from?: string },
  ): Promise<Result<OrderTimeline[], AppError>> {
    const models = result.from(await this.datasource.byOrder(orderId, opts));
    if (models.isError()) {
      return result.Error<OrderTimeline[], AppError>(models.ErrorValue())
        .unwrap();
    }
    const items: OrderTimeline[] = [];
    for (const m of models.SuccessValue()) {
      const e = result.from(m.toEntity());
      if (e.isError()) {
        return result.Error<OrderTimeline[], AppError>(e.ErrorValue()).unwrap();
      }
      items.push(e.SuccessValue());
    }
    return result.Success<OrderTimeline[], AppError>(items).unwrap();
  }

  async create(
    payload: CreateOrderTimelineRequest,
  ): Promise<Result<OrderTimeline, AppError>> {
    const entity = result.from(OrderTimeline.create(payload));
    if (entity.isError()) {
      return result.Error<OrderTimeline, AppError>(entity.ErrorValue())
        .unwrap();
    }
    const model = result.from(
      OrderTimelineModel.fromEntity(entity.SuccessValue()),
    );
    if (model.isError()) {
      return result.Error<OrderTimeline, AppError>(model.ErrorValue()).unwrap();
    }
    const persisted = result.from(
      await this.datasource.insert(model.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderTimeline, AppError>(persisted.ErrorValue())
        .unwrap();
    }
    return persisted.SuccessValue().toEntity();
  }
}
