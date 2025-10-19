import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from "../entities/index.ts";
import type { IProductRepository } from "../repositories/index.ts";

/**
 * Contrato de servico de dominio para produtos.
 * Exemplo de uso:
 * ```ts
 * const service: ProductService = new ProductServiceImpl(repository);
 * const created = result.from(await service.create({
 *   title: "Plano Voice Express",
 *   description: "Atendimento com IA",
 *   priceCents: 9900,
 * }));
 * if (created.isSuccess()) {
 *   console.log(created.SuccessValue().id);
 * }
 * ```
 */
export interface ProductService {
  getById(id: string): Promise<Result<Product, AppError>>;
  getByName(name: string): Promise<Result<Product[], AppError>>;
  listAll(): Promise<Result<Product[], AppError>>;
  create(payload: CreateProductRequest): Promise<Result<Product, AppError>>;
  update(payload: UpdateProductRequest): Promise<Result<Product, AppError>>;
  deactivate(id: string): Promise<Result<Product, AppError>>;
}

/**
 * Implementacao padrao que delega persistencia ao repositorio.
 * Exemplo de uso:
 * ```ts
 * const service = new ProductService(repository);
 * const product = result.from(await service.getById("product-id"));
 * if (product.isError()) {
 *   console.error(product.ErrorValue());
 * }
 * ```
 */
export class ProductServiceImpl implements ProductService {
  constructor(private readonly repository: IProductRepository) {}

  async getById(id: string): Promise<Result<Product, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<Product, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.findById(id);
  }

  async listAll(): Promise<Result<Product[], AppError>> {
    return await this.repository.list();
  }

  async getByName(name: string): Promise<Result<Product[], AppError>> {
    const validation = validateName(name);
    if (validation.isError()) {
      return result.Error<Product[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(name);
  }

  async create(
    payload: CreateProductRequest,
  ): Promise<Result<Product, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateProductRequest,
  ): Promise<Result<Product, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<Product, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<Product, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<Product, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateName = (name: string): ResultHandler<void, AppError> => {
  if (!name?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
