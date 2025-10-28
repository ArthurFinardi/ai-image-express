import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  CreateOrderItemRequest,
  OrderItem,
  OrderItemService,
  UpdateOrderItemRequest,
} from "../domain/index.ts";

export type {
  CreateOrderItemRequest,
  UpdateOrderItemRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel para itens de pedido.
 * Exemplo de uso:
 * ```ts
 * const list = await viewModel.list();
 * ```
 */
export interface IOrderItemViewModel {
  list(): Promise<Result<OrderItem[], AppError>>;
  listByOrder(orderId: string): Promise<Result<OrderItem[], AppError>>;
  get(id: string): Promise<Result<OrderItem, AppError>>;
  findByName(term: string): Promise<Result<OrderItem[], AppError>>;
  create(payload: CreateOrderItemRequest): Promise<Result<OrderItem, AppError>>;
  update(payload: UpdateOrderItemRequest): Promise<Result<OrderItem, AppError>>;
  deactivate(id: string): Promise<Result<OrderItem, AppError>>;
}

export class OrderItemViewModel implements IOrderItemViewModel {
  constructor(private readonly service: OrderItemService) {}

  async list(): Promise<Result<OrderItem[], AppError>> {
    return await this.service.listAll();
  }

  async listByOrder(orderId: string): Promise<Result<OrderItem[], AppError>> {
    return await this.service.listByOrder(orderId);
  }

  async get(id: string): Promise<Result<OrderItem, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<OrderItem[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateOrderItemRequest,
  ): Promise<Result<OrderItem, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateOrderItemRequest,
  ): Promise<Result<OrderItem, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<OrderItem, AppError>> {
    return await this.service.deactivate(id);
  }
}
