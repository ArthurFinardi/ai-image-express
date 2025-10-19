import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

export type OrderCounterStatus =
  | "pending_payment"
  | "paid"
  | "canceled"
  | "failed"
  | "refunded"
  | "processing"
  | "completed";

/**
 * Snapshot persistido dos contadores de pedidos.
 * Exemplo de uso:
 * ```ts
 * const snapshot: OrderCountersSnapshot = {
 *   id: crypto.randomUUID(),
 *   status: "pending_payment",
 *   totalOrders: 5,
 *   totalAmountCents: 49500,
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface OrderCountersSnapshot {
  id: string;
  status: OrderCounterStatus;
  totalOrders: number;
  totalAmountCents: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload para criacao de contadores de pedidos.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateOrderCountersRequest = {
 *   status: "pending_payment",
 *   totalOrders: 5,
 *   totalAmountCents: 49500,
 * };
 * ```
 */
export interface CreateOrderCountersRequest {
  status: OrderCounterStatus;
  totalOrders: number;
  totalAmountCents: number;
}

/**
 * Payload de atualizacao de contadores.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateOrderCountersRequest = {
 *   id: "order-counters-id",
 *   totalOrders: 8,
 * };
 * ```
 */
export interface UpdateOrderCountersRequest {
  id: string;
  status?: OrderCounterStatus;
  totalOrders?: number;
  totalAmountCents?: number;
  active?: boolean;
}

/**
 * Entidade OrderCounters responsavel por garantir consistencia.
 */
export class OrderCounters {
  private constructor(private readonly snapshot: OrderCountersSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get status(): OrderCounterStatus {
    return this.snapshot.status;
  }

  get totalOrders(): number {
    return this.snapshot.totalOrders;
  }

  get totalAmountCents(): number {
    return this.snapshot.totalAmountCents;
  }

  get active(): boolean {
    return this.snapshot.active;
  }

  get createdAt(): string {
    return this.snapshot.createdAt;
  }

  get updatedAt(): string {
    return this.snapshot.updatedAt;
  }

  /**
   * Retorna snapshot serializavel dos contadores.
   * Exemplo de uso:
   * ```ts
   * const snapshot = counters.toSnapshot();
   * ```
   */
  toSnapshot(): OrderCountersSnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria contadores com dados fornecidos.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(OrderCounters.create(payload));
   * ```
   */
  static create(
    payload: CreateOrderCountersRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<OrderCounters, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<OrderCounters, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nowIso = clock().toISOString();
    return result.Success<OrderCounters, AppError>(
      new OrderCounters({
        id: idProvider(),
        status: payload.status,
        totalOrders: payload.totalOrders,
        totalAmountCents: payload.totalAmountCents,
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      }),
    ).unwrap();
  }

  /**
   * Restaura contadores a partir do snapshot.
   */
  static restore(
    snapshot: OrderCountersSnapshot,
  ): Result<OrderCounters, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<OrderCounters, AppError>(validation.ErrorValue())
        .unwrap();
    }

    return result.Success<OrderCounters, AppError>(
      new OrderCounters({ ...snapshot }),
    ).unwrap();
  }

  /**
   * Atualiza contadores com novos valores.
   * Exemplo de uso:
   * ```ts
   * const updated = result.from(counters.update({ totalOrders: 10 }));
   * ```
   */
  update(
    changes: UpdateOrderCountersRequest,
    clock: () => Date = () => new Date(),
  ): Result<OrderCounters, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<OrderCounters, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nextSnapshot: OrderCountersSnapshot = {
      ...this.snapshot,
      status: changes.status ?? this.snapshot.status,
      totalOrders: changes.totalOrders ?? this.snapshot.totalOrders,
      totalAmountCents: changes.totalAmountCents ??
        this.snapshot.totalAmountCents,
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<OrderCounters, AppError>(
      new OrderCounters(nextSnapshot),
    ).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateOrderCountersRequest,
): ResultHandler<void, AppError> => {
  if (!VALID_STATUS.has(payload.status)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_INVALID_STATUS", "Status invalido"),
    );
  }

  if (!Number.isInteger(payload.totalOrders) || payload.totalOrders < 0) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_COUNTERS_INVALID_TOTAL_ORDERS",
        "Total de pedidos deve ser inteiro nao negativo",
      ),
    );
  }

  if (
    !Number.isInteger(payload.totalAmountCents) ||
    payload.totalAmountCents < 0
  ) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_COUNTERS_INVALID_TOTAL_AMOUNT",
        "Total em centavos deve ser inteiro nao negativo",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: OrderCountersSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_INVALID_ID", "Id obrigatorio"),
    );
  }

  const baseValidation = validateCreatePayload({
    status: snapshot.status,
    totalOrders: snapshot.totalOrders,
    totalAmountCents: snapshot.totalAmountCents,
  });
  if (baseValidation.isError()) {
    return baseValidation;
  }

  if (typeof snapshot.active !== "boolean") {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_COUNTERS_INVALID_ACTIVE",
        "Flag active obrigatoria",
      ),
    );
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  snapshot: OrderCountersSnapshot,
  changes: UpdateOrderCountersRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.status !== undefined && !VALID_STATUS.has(changes.status)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_INVALID_STATUS", "Status invalido"),
    );
  }

  if (changes.totalOrders !== undefined) {
    if (!Number.isInteger(changes.totalOrders) || changes.totalOrders < 0) {
      return result.Error<void, AppError>(
        createAppError(
          "ORDER_COUNTERS_INVALID_TOTAL_ORDERS",
          "Total de pedidos deve ser inteiro nao negativo",
        ),
      );
    }
  }

  if (changes.totalAmountCents !== undefined) {
    if (
      !Number.isInteger(changes.totalAmountCents) ||
      changes.totalAmountCents < 0
    ) {
      return result.Error<void, AppError>(
        createAppError(
          "ORDER_COUNTERS_INVALID_TOTAL_AMOUNT",
          "Total em centavos deve ser inteiro nao negativo",
        ),
      );
    }
  }

  return result.Success<void, AppError>(undefined);
};

const isIsoDate = (value: string): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
};

const VALID_STATUS = new Set<OrderCounterStatus>([
  "pending_payment",
  "paid",
  "canceled",
  "failed",
  "refunded",
  "processing",
  "completed",
]);
