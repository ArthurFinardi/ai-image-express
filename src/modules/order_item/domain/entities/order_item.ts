import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Snapshot persistido de um item de pedido.
 * Exemplo de uso:
 * ```ts
 * const snapshot: OrderItemSnapshot = {
 *   id: crypto.randomUUID(),
 *   orderId: "order-id",
 *   productId: "product-id",
 *   title: "Plano Voice Express",
 *   quantity: 1,
 *   unitPriceCents: 9900,
 *   totalPriceCents: 9900,
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface OrderItemSnapshot {
  id: string;
  orderId: string;
  productId: string;
  title: string;
  quantity: number;
  unitPriceCents: number;
  totalPriceCents: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload para criar item de pedido.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateOrderItemRequest = {
 *   orderId: "order-id",
 *   productId: "product-id",
 *   title: "Plano Voice Express",
 *   quantity: 1,
 *   unitPriceCents: 9900,
 * };
 * ```
 */
export interface CreateOrderItemRequest {
  orderId: string;
  productId: string;
  title: string;
  quantity: number;
  unitPriceCents: number;
}

/**
 * Payload para atualizar item de pedido.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateOrderItemRequest = {
 *   id: "order-item-id",
 *   quantity: 2,
 * };
 * ```
 */
export interface UpdateOrderItemRequest {
  id: string;
  title?: string;
  quantity?: number;
  unitPriceCents?: number;
  totalPriceCents?: number;
  active?: boolean;
}

/**
 * Entidade de dominio OrderItem responsavel pelas regras de validacao.
 */
export class OrderItem {
  private constructor(private readonly snapshot: OrderItemSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get orderId(): string {
    return this.snapshot.orderId;
  }

  get productId(): string {
    return this.snapshot.productId;
  }

  get title(): string {
    return this.snapshot.title;
  }

  get quantity(): number {
    return this.snapshot.quantity;
  }

  get unitPriceCents(): number {
    return this.snapshot.unitPriceCents;
  }

  get totalPriceCents(): number {
    return this.snapshot.totalPriceCents;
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
   * Retorna snapshot serializavel da entidade.
   * Exemplo de uso:
   * ```ts
   * const snapshot = orderItem.toSnapshot();
   * ```
   */
  toSnapshot(): OrderItemSnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria nova instancia a partir do payload.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(OrderItem.create(payload));
   * ```
   */
  static create(
    payload: CreateOrderItemRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<OrderItem, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<OrderItem, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nowIso = clock().toISOString();
    const total = payload.quantity * payload.unitPriceCents;
    return result.Success<OrderItem, AppError>(
      new OrderItem({
        id: idProvider(),
        orderId: payload.orderId.trim(),
        productId: payload.productId.trim(),
        title: payload.title.trim(),
        quantity: payload.quantity,
        unitPriceCents: payload.unitPriceCents,
        totalPriceCents: total,
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      }),
    ).unwrap();
  }

  /**
   * Restaura entidade a partir do snapshot.
   * Exemplo de uso:
   * ```ts
   * const restored = result.from(OrderItem.restore(snapshot));
   * ```
   */
  static restore(snapshot: OrderItemSnapshot): Result<OrderItem, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<OrderItem, AppError>(validation.ErrorValue())
        .unwrap();
    }

    return result.Success<OrderItem, AppError>(
      new OrderItem({ ...snapshot }),
    ).unwrap();
  }

  /**
   * Atualiza entidade com novos dados.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.from(orderItem.update({ quantity: 2 }));
   * ```
   */
  update(
    changes: UpdateOrderItemRequest,
    clock: () => Date = () => new Date(),
  ): Result<OrderItem, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<OrderItem, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const unitPrice = changes.unitPriceCents ?? this.snapshot.unitPriceCents;
    const quantity = changes.quantity ?? this.snapshot.quantity;
    const total = changes.totalPriceCents ??
      quantity * unitPrice;

    const nextSnapshot: OrderItemSnapshot = {
      ...this.snapshot,
      title: changes.title?.trim() ?? this.snapshot.title,
      quantity,
      unitPriceCents: unitPrice,
      totalPriceCents: total,
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<OrderItem, AppError>(
      new OrderItem(nextSnapshot),
    ).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateOrderItemRequest,
): ResultHandler<void, AppError> => {
  if (!payload.orderId?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_ORDER", "Order obrigatorio"),
    );
  }

  if (!payload.productId?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_PRODUCT", "Produto obrigatorio"),
    );
  }

  if (!payload.title?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }

  if (!Number.isInteger(payload.quantity) || payload.quantity <= 0) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_ITEM_INVALID_QUANTITY",
        "Quantidade deve ser positiva",
      ),
    );
  }

  if (
    !Number.isInteger(payload.unitPriceCents) || payload.unitPriceCents <= 0
  ) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_ITEM_INVALID_UNIT_PRICE",
        "Preco unitario deve ser positivo",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: OrderItemSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_ID", "Id obrigatorio"),
    );
  }

  const payloadValidation = validateCreatePayload({
    orderId: snapshot.orderId,
    productId: snapshot.productId,
    title: snapshot.title,
    quantity: snapshot.quantity,
    unitPriceCents: snapshot.unitPriceCents,
  });
  if (payloadValidation.isError()) {
    return payloadValidation;
  }

  if (
    !Number.isInteger(snapshot.totalPriceCents) || snapshot.totalPriceCents <= 0
  ) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_ITEM_INVALID_TOTAL_PRICE",
        "Total deve ser positivo",
      ),
    );
  }

  if (typeof snapshot.active !== "boolean") {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_ACTIVE", "Flag active obrigatoria"),
    );
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  current: OrderItemSnapshot,
  changes: UpdateOrderItemRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== current.id) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.title !== undefined && !changes.title.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }

  if (changes.quantity !== undefined) {
    if (!Number.isInteger(changes.quantity) || changes.quantity <= 0) {
      return result.Error<void, AppError>(
        createAppError(
          "ORDER_ITEM_INVALID_QUANTITY",
          "Quantidade deve ser positiva",
        ),
      );
    }
  }

  if (changes.unitPriceCents !== undefined) {
    if (
      !Number.isInteger(changes.unitPriceCents) || changes.unitPriceCents <= 0
    ) {
      return result.Error<void, AppError>(
        createAppError(
          "ORDER_ITEM_INVALID_UNIT_PRICE",
          "Preco unitario deve ser positivo",
        ),
      );
    }
  }

  if (changes.totalPriceCents !== undefined) {
    if (
      !Number.isInteger(changes.totalPriceCents) || changes.totalPriceCents <= 0
    ) {
      return result.Error<void, AppError>(
        createAppError(
          "ORDER_ITEM_INVALID_TOTAL_PRICE",
          "Total deve ser positivo",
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
