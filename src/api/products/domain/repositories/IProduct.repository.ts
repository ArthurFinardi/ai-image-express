import type {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from "../entities/index.ts";
import type { AppError, Result } from "../../../../core/index.ts";

/**
 * Contrato para persistencia e recuperacao de produtos.
 * Exemplo de uso:
 * ```ts
 * const outcome = result.from(await repository.findById("product-id"));
 * if (outcome.isSuccess()) {
 *   console.log(outcome.SuccessValue().title);
 * }
 * ```
 */
export interface IProductRepository {
  findById(id: string): Promise<Result<Product, AppError>>;
  findByName(name: string): Promise<Result<Product[], AppError>>;
  list(): Promise<Result<Product[], AppError>>;
  create(payload: CreateProductRequest): Promise<Result<Product, AppError>>;
  update(payload: UpdateProductRequest): Promise<Result<Product, AppError>>;
  deactivate(id: string): Promise<Result<Product, AppError>>;
}
