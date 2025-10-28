import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  CreateOrderItemRequest,
  OrderItem,
  UpdateOrderItemRequest,
} from "../entities/index.ts";

/**
 * Contrato do repositorio de itens de pedido.
 * Exemplo de uso:
 * ```ts
 * const item = await repository.findById("order-item-id");
 * ```
 */
export interface IOrderItemRepository {
  findById(id: string): Promise<Result<OrderItem, AppError>>;
  findByName(term: string): Promise<Result<OrderItem[], AppError>>;
  list(): Promise<Result<OrderItem[], AppError>>;
  findByOrderId(orderId: string): Promise<Result<OrderItem[], AppError>>;
  create(payload: CreateOrderItemRequest): Promise<Result<OrderItem, AppError>>;
  update(payload: UpdateOrderItemRequest): Promise<Result<OrderItem, AppError>>;
  deactivate(id: string): Promise<Result<OrderItem, AppError>>;
}
