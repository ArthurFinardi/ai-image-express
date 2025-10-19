import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateProductSummaryRequest,
  ProductSummary,
  UpdateProductSummaryRequest,
} from "../entities/index.ts";
import type { IProductSummaryRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para resumos de produto.
 * Exemplo de uso:
 * ```ts
 * const list = await service.listAll();
 * ```
 */
export interface ProductSummaryService {
  getById(id: string): Promise<Result<ProductSummary, AppError>>;
  getByName(term: string): Promise<Result<ProductSummary[], AppError>>;
  listAll(): Promise<Result<ProductSummary[], AppError>>;
  create(
    payload: CreateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>>;
  update(
    payload: UpdateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>>;
  deactivate(id: string): Promise<Result<ProductSummary, AppError>>;
}

/**
 * Implementacao padrao do servico de resumos de produto.
 */
export class ProductSummaryServiceImpl implements ProductSummaryService {
  constructor(private readonly repository: IProductSummaryRepository) {}

  async getById(id: string): Promise<Result<ProductSummary, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<ProductSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<ProductSummary[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<ProductSummary[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<ProductSummary[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<ProductSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<ProductSummary, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<ProductSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("PRODUCT_SUMMARY_INVALID_TERM", "Termo obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
