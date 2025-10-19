import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  CreateOrderCountersRequest,
  OrderCounters,
  OrderCountersService,
  UpdateOrderCountersRequest,
} from "../domain/index.ts";

export type {
  CreateOrderCountersRequest,
  UpdateOrderCountersRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel de contadores de pedidos.
 * Exemplo de uso:
 * ```ts
 * const counters = await viewModel.list();
 * ```
 */
export interface IOrderCountersViewModel {
  list(): Promise<Result<OrderCounters[], AppError>>;
  get(id: string): Promise<Result<OrderCounters, AppError>>;
  findByName(term: string): Promise<Result<OrderCounters[], AppError>>;
  create(
    payload: CreateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>>;
  update(
    payload: UpdateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>>;
  deactivate(id: string): Promise<Result<OrderCounters, AppError>>;
}

export class OrderCountersViewModel implements IOrderCountersViewModel {
  constructor(private readonly service: OrderCountersService) {}

  async list(): Promise<Result<OrderCounters[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<OrderCounters, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<OrderCounters[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<OrderCounters, AppError>> {
    return await this.service.deactivate(id);
  }
}
