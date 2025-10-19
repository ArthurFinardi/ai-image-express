import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  CreateOrderCountersRequest,
  OrderCounters,
  UpdateOrderCountersRequest,
} from "../entities/index.ts";

/**
 * Repositorio de contadores de pedidos.
 * Exemplo de uso:
 * ```ts
 * const summary = await repository.findById("order-counter-id");
 * ```
 */
export interface IOrderCountersRepository {
  findById(id: string): Promise<Result<OrderCounters, AppError>>;
  findByName(term: string): Promise<Result<OrderCounters[], AppError>>;
  list(): Promise<Result<OrderCounters[], AppError>>;
  create(
    payload: CreateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>>;
  update(
    payload: UpdateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>>;
  deactivate(id: string): Promise<Result<OrderCounters, AppError>>;
}
