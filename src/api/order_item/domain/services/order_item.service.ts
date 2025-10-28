import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateOrderItemRequest,
  OrderItem,
  UpdateOrderItemRequest,
} from "../entities/index.ts";
import type { IOrderItemRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para itens de pedido.
 * Exemplo de uso:
 * ```ts
 * const created = result.from(await service.create(payload));
 * ```
 */
export interface OrderItemService {
  getById(id: string): Promise<Result<OrderItem, AppError>>;
  getByName(term: string): Promise<Result<OrderItem[], AppError>>;
  listAll(): Promise<Result<OrderItem[], AppError>>;
  listByOrder(orderId: string): Promise<Result<OrderItem[], AppError>>;
  create(payload: CreateOrderItemRequest): Promise<Result<OrderItem, AppError>>;
  update(payload: UpdateOrderItemRequest): Promise<Result<OrderItem, AppError>>;
  deactivate(id: string): Promise<Result<OrderItem, AppError>>;
}

/**
 * Implementacao padrao do servico que delega ao repositorio.
 */
export class OrderItemServiceImpl implements OrderItemService {
  constructor(private readonly repository: IOrderItemRepository) {}

  async getById(id: string): Promise<Result<OrderItem, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<OrderItem, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<OrderItem[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<OrderItem[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<OrderItem[], AppError>> {
    return await this.repository.list();
  }

  async listByOrder(orderId: string): Promise<Result<OrderItem[], AppError>> {
    const validation = validateId(orderId);
    if (validation.isError()) {
      return result.Error<OrderItem[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByOrderId(orderId);
  }

  async create(
    payload: CreateOrderItemRequest,
  ): Promise<Result<OrderItem, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateOrderItemRequest,
  ): Promise<Result<OrderItem, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<OrderItem, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<OrderItem, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<OrderItem, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_ITEM_INVALID_TITLE", "Titulo obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
