import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

export type TimelineCategory =
  | "order"
  | "payment"
  | "fulfillment"
  | "sla"
  | "system"
  | "note";

export type TimelineLevel = "info" | "warn" | "error";

export interface OrderTimelineSnapshot {
  id: string;
  orderId: string;
  category: TimelineCategory;
  eventType: string;
  level: TimelineLevel;
  message: string;
  meta: Record<string, unknown> | null;
  actorId: string | null;
  active: boolean;
  createdAt: string;
}

export interface CreateOrderTimelineRequest {
  orderId: string;
  category: TimelineCategory;
  eventType: string;
  level?: TimelineLevel;
  message: string;
  meta?: Record<string, unknown> | null;
  actorId?: string | null;
  createdAt?: string;
}

export class OrderTimeline {
  private constructor(private readonly snapshotRef: OrderTimelineSnapshot) {}

  toSnapshot(): OrderTimelineSnapshot {
    return { ...this.snapshotRef, meta: this.snapshotRef.meta ?? null };
  }

  static create(
    request: CreateOrderTimelineRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<OrderTimeline, AppError> {
    const validation = validateCreate(request);
    if (validation.isError()) {
      return result.Error<OrderTimeline, AppError>(validation.ErrorValue())
        .unwrap();
    }
    const createdAt = request.createdAt ?? clock().toISOString();
    return result.Success<OrderTimeline, AppError>(
      new OrderTimeline({
        id: idProvider(),
        orderId: request.orderId,
        category: request.category,
        eventType: request.eventType.trim(),
        level: request.level ?? "info",
        message: request.message.trim(),
        meta: request.meta ?? null,
        actorId: request.actorId ?? null,
        active: true,
        createdAt,
      }),
    ).unwrap();
  }

  static restore(
    snapshot: OrderTimelineSnapshot,
  ): Result<OrderTimeline, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<OrderTimeline, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return result.Success<OrderTimeline, AppError>(
      new OrderTimeline({ ...snapshot, meta: snapshot.meta ?? null }),
    ).unwrap();
  }
}

const allowedCategories = new Set<TimelineCategory>([
  "order",
  "payment",
  "fulfillment",
  "sla",
  "system",
  "note",
]);

const allowedLevels = new Set<TimelineLevel>(["info", "warn", "error"]);

const validateCreate = (
  req: CreateOrderTimelineRequest,
): ResultHandler<void, AppError> => {
  if (!req.orderId?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_TIMELINE_INVALID_ORDER", "orderId obrigatorio"),
    );
  }
  if (!allowedCategories.has(req.category)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_TIMELINE_INVALID_CATEGORY", "Categoria invalida"),
    );
  }
  if (!req.eventType?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_TIMELINE_INVALID_EVENT", "eventType obrigatorio"),
    );
  }
  if (req.level && !allowedLevels.has(req.level)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_TIMELINE_INVALID_LEVEL", "Nivel invalido"),
    );
  }
  if (!req.message?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_TIMELINE_INVALID_MESSAGE", "Mensagem obrigatoria"),
    );
  }
  if (req.createdAt && Number.isNaN(Date.parse(req.createdAt))) {
    return result.Error<void, AppError>(
      createAppError("ORDER_TIMELINE_INVALID_DATE", "Data invalida"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  s: OrderTimelineSnapshot,
): ResultHandler<void, AppError> => {
  if (!s.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_TIMELINE_INVALID_ID", "Id obrigatorio"),
    );
  }
  return validateCreate({
    orderId: s.orderId,
    category: s.category,
    eventType: s.eventType,
    level: s.level,
    message: s.message,
    meta: s.meta ?? undefined,
    actorId: s.actorId ?? undefined,
    createdAt: s.createdAt,
  });
};
