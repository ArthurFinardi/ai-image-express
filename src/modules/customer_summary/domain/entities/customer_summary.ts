import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Snapshot persistido de um resumo de cliente.
 * Exemplo de uso:
 * ```ts
 * const snapshot: CustomerSummarySnapshot = {
 *   id: crypto.randomUUID(),
 *   customerId: "11111111-1111-1111-1111-111111111111",
 *   name: "Maria Oliveira",
 *   email: "maria.oliveira@example.com",
 *   totalOrders: 3,
 *   lastOrderAt: "2024-02-02T14:22:00Z",
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface CustomerSummarySnapshot {
  id: string;
  customerId: string;
  name: string;
  email: string;
  totalOrders: number;
  lastOrderAt: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload para criacao de resumo de cliente.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateCustomerSummaryRequest = {
 *   customerId: "11111111-1111-1111-1111-111111111111",
 *   name: "Maria Oliveira",
 *   email: "maria.oliveira@example.com",
 *   totalOrders: 3,
 *   lastOrderAt: new Date().toISOString(),
 * };
 * ```
 */
export interface CreateCustomerSummaryRequest {
  customerId: string;
  name: string;
  email: string;
  totalOrders: number;
  lastOrderAt?: string | null;
}

/**
 * Payload para atualizacao de resumo de cliente.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateCustomerSummaryRequest = {
 *   id: "customer-summary-id",
 *   totalOrders: 5,
 * };
 * ```
 */
export interface UpdateCustomerSummaryRequest {
  id: string;
  name?: string;
  email?: string;
  totalOrders?: number;
  lastOrderAt?: string | null;
  active?: boolean;
}

/**
 * Entidade responsavel pelas regras de resumo de cliente.
 */
export class CustomerSummary {
  private constructor(private readonly snapshot: CustomerSummarySnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get customerId(): string {
    return this.snapshot.customerId;
  }

  get name(): string {
    return this.snapshot.name;
  }

  get email(): string {
    return this.snapshot.email;
  }

  get totalOrders(): number {
    return this.snapshot.totalOrders;
  }

  get lastOrderAt(): string | null {
    return this.snapshot.lastOrderAt;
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
   * Retorna snapshot serializavel do resumo.
   * Exemplo de uso:
   * ```ts
   * const snapshot = summary.toSnapshot();
   * ```
   */
  toSnapshot(): CustomerSummarySnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria resumo de cliente a partir do payload informado.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(CustomerSummary.create(payload));
   * ```
   */
  static create(
    payload: CreateCustomerSummaryRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<CustomerSummary, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<CustomerSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nowIso = clock().toISOString();
    return result.Success<CustomerSummary, AppError>(
      new CustomerSummary({
        id: idProvider(),
        customerId: payload.customerId.trim(),
        name: payload.name.trim(),
        email: payload.email.trim(),
        totalOrders: payload.totalOrders,
        lastOrderAt: sanitizeDate(payload.lastOrderAt),
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      }),
    ).unwrap();
  }

  /**
   * Restaura resumo a partir do snapshot persistido.
   */
  static restore(
    snapshot: CustomerSummarySnapshot,
  ): Result<CustomerSummary, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<CustomerSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }

    return result.Success<CustomerSummary, AppError>(
      new CustomerSummary({ ...snapshot }),
    ).unwrap();
  }

  /**
   * Atualiza dados do resumo.
   * Exemplo de uso:
   * ```ts
   * const updated = result.from(summary.update({ totalOrders: 5 }));
   * ```
   */
  update(
    changes: UpdateCustomerSummaryRequest,
    clock: () => Date = () => new Date(),
  ): Result<CustomerSummary, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<CustomerSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nextSnapshot: CustomerSummarySnapshot = {
      ...this.snapshot,
      name: changes.name?.trim() ?? this.snapshot.name,
      email: changes.email?.trim() ?? this.snapshot.email,
      totalOrders: changes.totalOrders ?? this.snapshot.totalOrders,
      lastOrderAt: sanitizeDate(
        changes.lastOrderAt ?? this.snapshot.lastOrderAt,
      ),
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<CustomerSummary, AppError>(
      new CustomerSummary(nextSnapshot),
    ).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateCustomerSummaryRequest,
): ResultHandler<void, AppError> => {
  if (!payload.customerId?.trim()) {
    return result.Error<void, AppError>(
      createAppError(
        "CUSTOMER_SUMMARY_INVALID_CUSTOMER_ID",
        "CustomerId obrigatorio",
      ),
    );
  }

  if (!payload.name?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (!isValidEmail(payload.email)) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_EMAIL", "Email invalido"),
    );
  }

  if (!Number.isInteger(payload.totalOrders) || payload.totalOrders < 0) {
    return result.Error<void, AppError>(
      createAppError(
        "CUSTOMER_SUMMARY_INVALID_TOTAL_ORDERS",
        "Total de pedidos deve ser inteiro nao negativo",
      ),
    );
  }

  if (payload.lastOrderAt && !isIsoDate(payload.lastOrderAt)) {
    return result.Error<void, AppError>(
      createAppError(
        "CUSTOMER_SUMMARY_INVALID_LAST_ORDER_AT",
        "Data do ultimo pedido invalida",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: CustomerSummarySnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_ID", "Id obrigatorio"),
    );
  }

  const baseValidation = validateCreatePayload({
    customerId: snapshot.customerId,
    name: snapshot.name,
    email: snapshot.email,
    totalOrders: snapshot.totalOrders,
    lastOrderAt: snapshot.lastOrderAt ?? undefined,
  });
  if (baseValidation.isError()) {
    return baseValidation;
  }

  if (typeof snapshot.active !== "boolean") {
    return result.Error<void, AppError>(
      createAppError(
        "CUSTOMER_SUMMARY_INVALID_ACTIVE",
        "Flag active obrigatoria",
      ),
    );
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  snapshot: CustomerSummarySnapshot,
  changes: UpdateCustomerSummaryRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.name !== undefined && !changes.name.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (changes.email !== undefined && !isValidEmail(changes.email)) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_EMAIL", "Email invalido"),
    );
  }

  if (changes.totalOrders !== undefined) {
    if (!Number.isInteger(changes.totalOrders) || changes.totalOrders < 0) {
      return result.Error<void, AppError>(
        createAppError(
          "CUSTOMER_SUMMARY_INVALID_TOTAL_ORDERS",
          "Total de pedidos deve ser inteiro nao negativo",
        ),
      );
    }
  }

  if (changes.lastOrderAt !== undefined && changes.lastOrderAt !== null) {
    if (!isIsoDate(changes.lastOrderAt)) {
      return result.Error<void, AppError>(
        createAppError(
          "CUSTOMER_SUMMARY_INVALID_LAST_ORDER_AT",
          "Data do ultimo pedido invalida",
        ),
      );
    }
  }

  return result.Success<void, AppError>(undefined);
};

const sanitizeDate = (
  value: string | null | undefined,
): string | null => {
  if (value === undefined) {
    return null;
  }
  if (value === null) {
    return null;
  }
  return value.trim() || null;
};

const isIsoDate = (value: string): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
};

const isValidEmail = (value: string): boolean => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return false;
  }
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(trimmed);
};
