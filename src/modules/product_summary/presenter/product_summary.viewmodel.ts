import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  CreateProductSummaryRequest,
  ProductSummary,
  ProductSummaryService,
  UpdateProductSummaryRequest,
} from "../domain/index.ts";

export type {
  CreateProductSummaryRequest,
  UpdateProductSummaryRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel para resumos de produto.
 * Exemplo de uso:
 * ```ts
 * const summaries = await viewModel.list();
 * ```
 */
export interface IProductSummaryViewModel {
  list(): Promise<Result<ProductSummary[], AppError>>;
  get(id: string): Promise<Result<ProductSummary, AppError>>;
  findByName(term: string): Promise<Result<ProductSummary[], AppError>>;
  create(
    payload: CreateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>>;
  update(
    payload: UpdateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>>;
  deactivate(id: string): Promise<Result<ProductSummary, AppError>>;
}

export class ProductSummaryViewModel implements IProductSummaryViewModel {
  constructor(private readonly service: ProductSummaryService) {}

  async list(): Promise<Result<ProductSummary[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<ProductSummary, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<ProductSummary[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<ProductSummary, AppError>> {
    return await this.service.deactivate(id);
  }
}
