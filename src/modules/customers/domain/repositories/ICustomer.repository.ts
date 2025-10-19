import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  CreateCustomerRequest,
  Customer,
  UpdateCustomerRequest,
} from "../entities/index.ts";

/**
 * Repositorio de clientes.
 * Exemplo de uso:
 * ```ts
 * const outcome = await repository.findById("customer-id");
 * ```
 */
export interface ICustomerRepository {
  findById(id: string): Promise<Result<Customer, AppError>>;
  findByName(term: string): Promise<Result<Customer[], AppError>>;
  list(): Promise<Result<Customer[], AppError>>;
  create(payload: CreateCustomerRequest): Promise<Result<Customer, AppError>>;
  update(payload: UpdateCustomerRequest): Promise<Result<Customer, AppError>>;
  deactivate(id: string): Promise<Result<Customer, AppError>>;
}
