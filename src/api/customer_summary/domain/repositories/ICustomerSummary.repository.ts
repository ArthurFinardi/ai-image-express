import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  CreateCustomerSummaryRequest,
  CustomerSummary,
  UpdateCustomerSummaryRequest,
} from "../entities/index.ts";

/**
 * Repositorio de resumos de cliente.
 * Exemplo de uso:
 * ```ts
 * const summary = await repository.findById("summary-id");
 * ```
 */
export interface ICustomerSummaryRepository {
  findById(id: string): Promise<Result<CustomerSummary, AppError>>;
  findByName(term: string): Promise<Result<CustomerSummary[], AppError>>;
  list(): Promise<Result<CustomerSummary[], AppError>>;
  create(
    payload: CreateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>>;
  update(
    payload: UpdateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>>;
  deactivate(id: string): Promise<Result<CustomerSummary, AppError>>;
}
