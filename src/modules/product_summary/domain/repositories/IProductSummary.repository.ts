import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  CreateProductSummaryRequest,
  ProductSummary,
  UpdateProductSummaryRequest,
} from "../entities/index.ts";

/**
 * Repositorio de resumos de produto.
 * Exemplo de uso:
 * ```ts
 * const summary = await repository.findById("summary-id");
 * ```
 */
export interface IProductSummaryRepository {
  findById(id: string): Promise<Result<ProductSummary, AppError>>;
  findByName(term: string): Promise<Result<ProductSummary[], AppError>>;
  list(): Promise<Result<ProductSummary[], AppError>>;
  create(
    payload: CreateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>>;
  update(
    payload: UpdateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>>;
  deactivate(id: string): Promise<Result<ProductSummary, AppError>>;
}
