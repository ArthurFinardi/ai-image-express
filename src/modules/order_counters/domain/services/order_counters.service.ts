import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateOrderCountersRequest,
  OrderCounters,
  UpdateOrderCountersRequest,
} from "../entities/index.ts";
import type { IOrderCountersRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para contadores de pedidos.
 * Exemplo de uso:
 * ```ts
 * const list = await service.listAll();
 * ```
 */
export interface OrderCountersService {
  getById(id: string): Promise<Result<OrderCounters, AppError>>;
  getByName(term: string): Promise<Result<OrderCounters[], AppError>>;
  listAll(): Promise<Result<OrderCounters[], AppError>>;
  create(
    payload: CreateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>>;
  update(
    payload: UpdateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>>;
  deactivate(id: string): Promise<Result<OrderCounters, AppError>>;
}

/**
 * Implementacao padrao do servico.
 */
export class OrderCountersServiceImpl implements OrderCountersService {
  constructor(private readonly repository: IOrderCountersRepository) {}

  async getById(id: string): Promise<Result<OrderCounters, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<OrderCounters, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<OrderCounters[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<OrderCounters[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<OrderCounters[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<OrderCounters, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<OrderCounters, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<OrderCounters, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_COUNTERS_INVALID_STATUS", "Status obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
