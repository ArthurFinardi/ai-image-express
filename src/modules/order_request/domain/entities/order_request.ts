import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

export type OrderRequestStatus =
  | "pending_payment"
  | "paid"
  | "canceled"
  | "failed"
  | "refunded";

/**
 * Dados de um item associado ao pedido.
 * Exemplo de uso:
 * ```ts
 * const item: OrderRequestItem = {
 *   productId: "product-id",
 *   title: "Plano Voice Express",
 *   quantity: 1,
 *   unitPriceCents: 9900,
 *   totalPriceCents: 9900,
 * };
 * ```
 */
export interface OrderRequestItem {
  productId: string;
  title: string;
  quantity: number;
  unitPriceCents: number;
  totalPriceCents: number;
}

/**
 * Snapshot persistido de uma solicitacao de pedido.
 * Exemplo de uso:
 * ```ts
 * const snapshot: OrderRequestSnapshot = {
 *   id: crypto.randomUUID(),
 *   customerId: "customer-id",
 *   productId: "product-id",
 *   status: "pending_payment",
 *   amountCents: 9900,
 *   asaasChargeId: null,
 *   asaasInvoiceUrl: null,
 *   items: [],
 *   notes: null,
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface OrderRequestSnapshot {
  id: string;
  customerId: string;
  productId: string;
  status: OrderRequestStatus;
  amountCents: number;
  asaasChargeId: string | null;
  asaasInvoiceUrl: string | null;
  items: OrderRequestItem[];
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload de criacao de pedido.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateOrderRequest = {
 *   customerId: "customer-id",
 *   productId: "product-id",
 *   status: "pending_payment",
 *   amountCents: 9900,
 *   items: [item],
 *   notes: null,
 * };
 * ```
 */
export interface CreateOrderRequest {
  customerId: string;
  productId: string;
  status: OrderRequestStatus;
  amountCents: number;
  items: OrderRequestItem[];
  notes?: string | null;
  asaasChargeId?: string | null;
  asaasInvoiceUrl?: string | null;
}

/**
 * Payload de atualizacao de pedido.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateOrderRequest = {
 *   id: "order-id",
 *   status: "paid",
 * };
 * ```
 */
export interface UpdateOrderRequest {
  id: string;
  status?: OrderRequestStatus;
  amountCents?: number;
  asaasChargeId?: string | null;
  asaasInvoiceUrl?: string | null;
  notes?: string | null;
  active?: boolean;
}

/**
 * Entidade OrderRequest responsavel pelas regras de negocio.
 */
export class OrderRequest {
  private constructor(private readonly snapshot: OrderRequestSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get customerId(): string {
    return this.snapshot.customerId;
  }

  get productId(): string {
    return this.snapshot.productId;
  }

  get status(): OrderRequestStatus {
    return this.snapshot.status;
  }

  get amountCents(): number {
    return this.snapshot.amountCents;
  }

  get asaasChargeId(): string | null {
    return this.snapshot.asaasChargeId;
  }

  get asaasInvoiceUrl(): string | null {
    return this.snapshot.asaasInvoiceUrl;
  }

  get items(): OrderRequestItem[] {
    return this.snapshot.items.map((item) => ({ ...item }));
  }

  get notes(): string | null {
    return this.snapshot.notes;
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
   * Retorna snapshot imutavel do pedido.
   */
  toSnapshot(): OrderRequestSnapshot {
    return {
      ...this.snapshot,
      items: this.snapshot.items.map((item) => ({ ...item })),
    };
  }

  /**
   * Cria pedido a partir do payload.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(OrderRequest.create(payload));
   * ```
   */
  static create(
    payload: CreateOrderRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<OrderRequest, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<OrderRequest, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nowIso = clock().toISOString();
    return result.Success<OrderRequest, AppError>(
      new OrderRequest({
        id: idProvider(),
        customerId: payload.customerId.trim(),
        productId: payload.productId.trim(),
        status: payload.status,
        amountCents: payload.amountCents,
        asaasChargeId: sanitizeString(payload.asaasChargeId),
        asaasInvoiceUrl: sanitizeString(payload.asaasInvoiceUrl),
        notes: sanitizeString(payload.notes),
        items: payload.items.map(normalizeItem),
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      }),
    ).unwrap();
  }

  /**
   * Restaura pedido a partir do snapshot.
   */
  static restore(
    snapshot: OrderRequestSnapshot,
  ): Result<OrderRequest, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<OrderRequest, AppError>(validation.ErrorValue())
        .unwrap();
    }

    return result.Success<OrderRequest, AppError>(
      new OrderRequest({
        ...snapshot,
        items: snapshot.items.map(normalizeItem),
      }),
    ).unwrap();
  }

  /**
   * Atualiza pedido com novos dados.
   */
  update(
    changes: UpdateOrderRequest,
    clock: () => Date = () => new Date(),
  ): Result<OrderRequest, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<OrderRequest, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nextSnapshot: OrderRequestSnapshot = {
      ...this.snapshot,
      status: changes.status ?? this.snapshot.status,
      amountCents: changes.amountCents ?? this.snapshot.amountCents,
      asaasChargeId: sanitizeString(
        changes.asaasChargeId ?? this.snapshot.asaasChargeId,
      ),
      asaasInvoiceUrl: sanitizeString(
        changes.asaasInvoiceUrl ?? this.snapshot.asaasInvoiceUrl,
      ),
      notes: sanitizeString(changes.notes ?? this.snapshot.notes),
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<OrderRequest, AppError>(
      new OrderRequest(nextSnapshot),
    ).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateOrderRequest,
): ResultHandler<void, AppError> => {
  if (!payload.customerId?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_CUSTOMER", "Cliente obrigatorio"),
    );
  }

  if (!payload.productId?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_PRODUCT", "Produto obrigatorio"),
    );
  }

  if (!VALID_STATUS.has(payload.status)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_STATUS", "Status invalido"),
    );
  }

  if (!Number.isInteger(payload.amountCents) || payload.amountCents <= 0) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_REQUEST_INVALID_AMOUNT",
        "Valor deve ser inteiro positivo",
      ),
    );
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_ITEMS", "Itens obrigatorios"),
    );
  }

  for (const item of payload.items) {
    const validation = validateItem(item);
    if (validation.isError()) {
      return validation;
    }
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: OrderRequestSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_ID", "Id obrigatorio"),
    );
  }

  const payloadValidation = validateCreatePayload({
    customerId: snapshot.customerId,
    productId: snapshot.productId,
    status: snapshot.status,
    amountCents: snapshot.amountCents,
    items: snapshot.items,
    notes: snapshot.notes ?? undefined,
    asaasChargeId: snapshot.asaasChargeId ?? undefined,
    asaasInvoiceUrl: snapshot.asaasInvoiceUrl ?? undefined,
  });
  if (payloadValidation.isError()) {
    return payloadValidation;
  }

  if (typeof snapshot.active !== "boolean") {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_ACTIVE", "Flag active obrigatoria"),
    );
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  snapshot: OrderRequestSnapshot,
  changes: UpdateOrderRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.status !== undefined && !VALID_STATUS.has(changes.status)) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_STATUS", "Status invalido"),
    );
  }

  if (changes.amountCents !== undefined) {
    if (!Number.isInteger(changes.amountCents) || changes.amountCents <= 0) {
      return result.Error<void, AppError>(
        createAppError(
          "ORDER_REQUEST_INVALID_AMOUNT",
          "Valor deve ser inteiro positivo",
        ),
      );
    }
  }

  return result.Success<void, AppError>(undefined);
};

const validateItem = (
  item: OrderRequestItem,
): ResultHandler<void, AppError> => {
  if (!item.productId?.trim()) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_REQUEST_INVALID_ITEM_PRODUCT",
        "Produto obrigatorio",
      ),
    );
  }

  if (!item.title?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_ITEM_TITLE", "Titulo obrigatorio"),
    );
  }

  if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_REQUEST_INVALID_ITEM_QUANTITY",
        "Quantidade deve ser positiva",
      ),
    );
  }

  if (!Number.isInteger(item.unitPriceCents) || item.unitPriceCents <= 0) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_REQUEST_INVALID_ITEM_UNIT_PRICE",
        "Preco unitario deve ser positivo",
      ),
    );
  }

  if (!Number.isInteger(item.totalPriceCents) || item.totalPriceCents <= 0) {
    return result.Error<void, AppError>(
      createAppError(
        "ORDER_REQUEST_INVALID_ITEM_TOTAL_PRICE",
        "Total deve ser positivo",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const sanitizeString = (
  value: string | null | undefined,
): string | null => {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const normalizeItem = (item: OrderRequestItem): OrderRequestItem => ({
  productId: item.productId.trim(),
  title: item.title.trim(),
  quantity: item.quantity,
  unitPriceCents: item.unitPriceCents,
  totalPriceCents: item.totalPriceCents,
});

const isIsoDate = (value: string): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
};

const VALID_STATUS = new Set<OrderRequestStatus>([
  "pending_payment",
  "paid",
  "canceled",
  "failed",
  "refunded",
]);
