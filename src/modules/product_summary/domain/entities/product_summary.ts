import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Snapshot persistido do resumo de produto.
 * Exemplo de uso:
 * ```ts
 * const snapshot: ProductSummarySnapshot = {
 *   id: crypto.randomUUID(),
 *   productId: "00000000-0000-0000-0000-000000000000",
 *   title: "Plano Voice Express",
 *   active: true,
 *   totalOrders: 12,
 *   revenueCents: 118800,
 *   createdAt: new Date().toISOString(),
 *  updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface ProductSummarySnapshot {
  id: string;
  productId: string;
  title: string;
  active: boolean;
  totalOrders: number;
  revenueCents: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload de criacao do resumo do produto.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateProductSummaryRequest = {
 *   productId: "00000000-0000-0000-0000-000000000000",
 *   title: "Plano Voice Express",
 *   totalOrders: 12,
 *   revenueCents: 118800,
 *   active: true,
 * };
 * ```
 */
export interface CreateProductSummaryRequest {
  productId: string;
  title: string;
  totalOrders: number;
  revenueCents: number;
  active?: boolean;
}

/**
 * Payload de atualizacao do resumo.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateProductSummaryRequest = {
 *   id: "summary-id",
 *   totalOrders: 15,
 * };
 * ```
 */
export interface UpdateProductSummaryRequest {
  id: string;
  title?: string;
  totalOrders?: number;
  revenueCents?: number;
  active?: boolean;
}

/**
 * Entidade ProductSummary responsavel pelas regras de negocio.
 */
export class ProductSummary {
  private constructor(private readonly snapshot: ProductSummarySnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get productId(): string {
    return this.snapshot.productId;
  }

  get title(): string {
    return this.snapshot.title;
  }

  get active(): boolean {
    return this.snapshot.active;
  }

  get totalOrders(): number {
    return this.snapshot.totalOrders;
  }

  get revenueCents(): number {
    return this.snapshot.revenueCents;
  }

  get createdAt(): string {
    return this.snapshot.createdAt;
  }

  get updatedAt(): string {
    return this.snapshot.updatedAt;
  }

  /**
   * Retorna snapshot imutavel do resumo.
   */
  toSnapshot(): ProductSummarySnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria um resumo de produto.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(ProductSummary.create(payload));
   * ```
   */
  static create(
    payload: CreateProductSummaryRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<ProductSummary, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<ProductSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nowIso = clock().toISOString();
    return result.Success<ProductSummary, AppError>(
      new ProductSummary({
        id: idProvider(),
        productId: payload.productId.trim(),
        title: payload.title.trim(),
        active: payload.active ?? true,
        totalOrders: payload.totalOrders,
        revenueCents: payload.revenueCents,
        createdAt: nowIso,
        updatedAt: nowIso,
      }),
    ).unwrap();
  }

  /**
   * Restaura resumo a partir do snapshot persistido.
   */
  static restore(
    snapshot: ProductSummarySnapshot,
  ): Result<ProductSummary, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<ProductSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }

    return result.Success<ProductSummary, AppError>(
      new ProductSummary({ ...snapshot }),
    ).unwrap();
  }

  /**
   * Atualiza dados agregados do resumo.
   * Exemplo de uso:
   * ```ts
   * const updated = result.from(summary.update({ totalOrders: 20 }));
   * ```
   */
  update(
    changes: UpdateProductSummaryRequest,
    clock: () => Date = () => new Date(),
  ): Result<ProductSummary, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<ProductSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nextSnapshot: ProductSummarySnapshot = {
      ...this.snapshot,
      title: changes.title?.trim() ?? this.snapshot.title,
      totalOrders: changes.totalOrders ?? this.snapshot.totalOrders,
      revenueCents: changes.revenueCents ?? this.snapshot.revenueCents,
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<ProductSummary, AppError>(
      new ProductSummary(nextSnapshot),
    ).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateProductSummaryRequest,
): ResultHandler<void, AppError> => {
  if (!payload.productId?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_PRODUCT", "Produto obrigatorio"),
    );
  }

  if (!payload.title?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }

  if (!Number.isInteger(payload.totalOrders) || payload.totalOrders < 0) {
    return result.Error<void, AppError>(
      createAppError(
        "PRODUCT_SUMMARY_INVALID_TOTAL_ORDERS",
        "Total de pedidos deve ser inteiro nao negativo",
      ),
    );
  }

  if (
    !Number.isInteger(payload.revenueCents) || payload.revenueCents < 0
  ) {
    return result.Error<void, AppError>(
      createAppError(
        "PRODUCT_SUMMARY_INVALID_REVENUE",
        "Receita deve ser inteiro nao negativo",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: ProductSummarySnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_ID", "Id obrigatorio"),
    );
  }

  const baseValidation = validateCreatePayload({
    productId: snapshot.productId,
    title: snapshot.title,
    totalOrders: snapshot.totalOrders,
    revenueCents: snapshot.revenueCents,
    active: snapshot.active,
  });
  if (baseValidation.isError()) {
    return baseValidation;
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  snapshot: ProductSummarySnapshot,
  changes: UpdateProductSummaryRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.title !== undefined && !changes.title.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }

  if (changes.totalOrders !== undefined) {
    if (!Number.isInteger(changes.totalOrders) || changes.totalOrders < 0) {
      return result.Error<void, AppError>(
        createAppError(
          "PRODUCT_SUMMARY_INVALID_TOTAL_ORDERS",
          "Total de pedidos deve ser inteiro nao negativo",
        ),
      );
    }
  }

  if (changes.revenueCents !== undefined) {
    if (!Number.isInteger(changes.revenueCents) || changes.revenueCents < 0) {
      return result.Error<void, AppError>(
        createAppError(
          "PRODUCT_SUMMARY_INVALID_REVENUE",
          "Receita deve ser inteiro nao negativo",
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
