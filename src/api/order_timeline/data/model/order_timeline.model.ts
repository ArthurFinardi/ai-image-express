import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import {
  OrderTimeline,
  type TimelineCategory,
  type TimelineLevel,
} from "../../domain/entities/order_timeline.ts";

export interface OrderTimelineRecord {
  id: string;
  order_id: string;
  category: string;
  event_type: string;
  level: string;
  message: string;
  meta: Record<string, unknown> | null;
  actor_id: string | null;
  active: boolean;
  created_at: string;
}

export class OrderTimelineModel {
  private constructor(private readonly record: OrderTimelineRecord) {}

  static fromEntity(
    entity: OrderTimeline,
  ): Result<OrderTimelineModel, AppError> {
    const s = entity.toSnapshot();
    return result.Success<OrderTimelineModel, AppError>(
      new OrderTimelineModel({
        id: s.id,
        order_id: s.orderId,
        category: s.category,
        event_type: s.eventType,
        level: s.level,
        message: s.message,
        meta: s.meta ?? null,
        actor_id: s.actorId ?? null,
        active: s.active,
        created_at: s.createdAt,
      }),
    ).unwrap();
  }

  static fromRecord(
    record: OrderTimelineRecord,
  ): Result<OrderTimelineModel, AppError> {
    const restored = result.from(
      OrderTimeline.restore({
        id: record.id,
        orderId: record.order_id,
        category: record.category as TimelineCategory,
        eventType: record.event_type,
        level: record.level as TimelineLevel,
        message: record.message,
        meta: record.meta ?? null,
        actorId: record.actor_id ?? null,
        active: record.active,
        createdAt: record.created_at,
      }),
    );
    if (restored.isError()) {
      return result.Error<OrderTimelineModel, AppError>(restored.ErrorValue())
        .unwrap();
    }
    return result.Success<OrderTimelineModel, AppError>(
      new OrderTimelineModel({ ...record }),
    ).unwrap();
  }

  static fromJson(json: string): Result<OrderTimelineModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<OrderTimelineRecord>(json));
    if (parsed.isError()) {
      return result.Error<OrderTimelineModel, AppError>(
        createAppError(
          "ORDER_TIMELINE_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }
    return OrderTimelineModel.fromRecord(parsed.SuccessValue());
  }

  toEntity(): Result<OrderTimeline, AppError> {
    return OrderTimeline.restore({
      id: this.record.id,
      orderId: this.record.order_id,
      category: this.record.category as TimelineCategory,
      eventType: this.record.event_type,
      level: this.record.level as TimelineLevel,
      message: this.record.message,
      meta: this.record.meta ?? null,
      actorId: this.record.actor_id ?? null,
      active: this.record.active,
      createdAt: this.record.created_at,
    });
  }

  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "ORDER_TIMELINE_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  toRecord(): OrderTimelineRecord {
    return { ...this.record };
  }
}
