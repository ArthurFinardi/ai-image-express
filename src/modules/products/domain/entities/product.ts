import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Representa os campos persistidos de um produto.
 * Exemplo de uso:
 * ```ts
 * const snapshot: ProductSnapshot = {
 *   id: crypto.randomUUID(),
 *   title: "Plano Voice Express",
 *   description: "Plano com IA",
 *   priceCents: 9900,
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface ProductSnapshot {
  id: string;
  title: string;
  description: string;
  priceCents: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload para criar um produto no dominio.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateProductRequest = {
 *   title: "Plano Voice Express",
 *   description: "Atendimento via voz",
 *   priceCents: 9900,
 * };
 * ```
 */
export interface CreateProductRequest {
  title: string;
  description: string;
  priceCents: number;
}

/**
 * Payload para atualizar um produto existente.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateProductRequest = {
 *   id: "product-id",
 *   title: "Novo titulo",
 *   priceCents: 12900,
 * };
 * ```
 */
export interface UpdateProductRequest {
  id: string;
  title?: string;
  description?: string;
  priceCents?: number;
  active?: boolean;
}

/**
 * Entidade de dominio Product garantindo validacoes basicas.
 */
export class Product {
  private constructor(private readonly snapshot: ProductSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get title(): string {
    return this.snapshot.title;
  }

  get description(): string {
    return this.snapshot.description;
  }

  get priceCents(): number {
    return this.snapshot.priceCents;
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
   * Retorna representacao serializavel do produto.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(Product.create(payload));
   * if (created.isSuccess()) {
   *   const json = created.SuccessValue().toSnapshot();
   * }
   * ```
   */
  toSnapshot(): ProductSnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria um produto a partir de parametros do dominio.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(Product.create({
   *   title: "Plano Voice Express",
   *   description: "Plano com IA",
   *   priceCents: 9900,
   * }));
   * if (created.isSuccess()) {
   *   console.log(created.SuccessValue().id);
   * }
   * ```
   */
  static create(
    request: CreateProductRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<Product, AppError> {
    const validation = validatePayload(request);
    if (validation.isError()) {
      return result.Error<Product, AppError>(validation.ErrorValue()).unwrap();
    }

    const nowIso = clock().toISOString();
    return result
      .Success<Product, AppError>(
        new Product({
          id: idProvider(),
          title: request.title.trim(),
          description: request.description.trim(),
          priceCents: request.priceCents,
          active: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        }),
      )
      .unwrap();
  }

  /**
   * Restaura um produto a partir de dados persistidos.
   * Exemplo de uso:
   * ```ts
   * const restored = result.from(Product.restore(snapshot));
   * if (restored.isSuccess()) {
   *   console.log(restored.SuccessValue().title);
   * }
   * ```
   */
  static restore(snapshot: ProductSnapshot): Result<Product, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<Product, AppError>(validation.ErrorValue()).unwrap();
    }

    return result.Success<Product, AppError>(new Product({ ...snapshot }))
      .unwrap();
  }

  /**
   * Retorna uma nova instancia atualizada.
   * Exemplo de uso:
   * ```ts
   * const updated = result.from(product.update({ priceCents: 12900 }));
   * if (updated.isError()) {
   *   console.error(updated.ErrorValue().code);
   * }
   * ```
   */
  update(
    changes: UpdateProductRequest,
    clock: () => Date = () => new Date(),
  ): Result<Product, AppError> {
    const validation = validateUpdate(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<Product, AppError>(validation.ErrorValue()).unwrap();
    }

    const nextSnapshot: ProductSnapshot = {
      ...this.snapshot,
      title: changes.title?.trim() ?? this.snapshot.title,
      description: changes.description?.trim() ?? this.snapshot.description,
      priceCents: changes.priceCents ?? this.snapshot.priceCents,
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<Product, AppError>(new Product(nextSnapshot))
      .unwrap();
  }
}

const validatePayload = (
  request: CreateProductRequest,
): ResultHandler<void, AppError> => {
  if (!request.title?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }

  if (!request.description?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_DESCRIPTION", "Descricao obrigatoria"),
    );
  }

  if (!Number.isInteger(request.priceCents) || request.priceCents <= 0) {
    return result.Error<void, AppError>(
      createAppError(
        "PRODUCT_INVALID_PRICE",
        "Preco deve ser inteiro positivo",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: ProductSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_ID", "Id obrigatorio"),
    );
  }

  return validatePayload({
    title: snapshot.title,
    description: snapshot.description,
    priceCents: snapshot.priceCents,
  });
};

const validateUpdate = (
  current: ProductSnapshot,
  changes: UpdateProductRequest,
): ResultHandler<void, AppError> => {
  if (changes.priceCents !== undefined) {
    if (
      !Number.isInteger(changes.priceCents) || changes.priceCents <= 0
    ) {
      return result.Error<void, AppError>(
        createAppError(
          "PRODUCT_INVALID_PRICE",
          "Preco deve ser inteiro positivo",
        ),
      );
    }
  }

  if (changes.title !== undefined && !changes.title.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }

  if (changes.description !== undefined && !changes.description.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_DESCRIPTION", "Descricao obrigatoria"),
    );
  }

  if (changes.id && changes.id !== current.id) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_ID", "Id nao pode ser alterado"),
    );
  }

  return result.Success<void, AppError>(undefined);
};
