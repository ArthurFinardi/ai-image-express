import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  CreateOrderRequest,
  OrderRequest,
  UpdateOrderRequest,
} from "../entities/index.ts";

/**
 * Repositorio de solicitacoes de pedido.
 * Exemplo de uso:
 * ```ts
 * const outcome = await repository.findById("order-request-id");
 * ```
 */
export interface IOrderRequestRepository {
  findById(id: string): Promise<Result<OrderRequest, AppError>>;
  findByName(term: string): Promise<Result<OrderRequest[], AppError>>;
  list(): Promise<Result<OrderRequest[], AppError>>;
  listFiltered(params: {
    status?: string;
    fulfillmentStatus?: string;
    customerId?: string;
    from?: string;
    to?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }): Promise<Result<OrderRequest[], AppError>>;
  create(payload: CreateOrderRequest): Promise<Result<OrderRequest, AppError>>;
  update(payload: UpdateOrderRequest): Promise<Result<OrderRequest, AppError>>;
  deactivate(id: string): Promise<Result<OrderRequest, AppError>>;
}
