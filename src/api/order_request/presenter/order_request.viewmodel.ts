import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  CreateOrderRequest,
  OrderRequest,
  OrderRequestService,
  UpdateOrderRequest,
} from "../domain/index.ts";

export type {
  CreateOrderRequest,
  UpdateOrderRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel de solicitacoes de pedido.
 * Exemplo de uso:
 * ```ts
 * const list = await viewModel.list();
 * ```
 */
export interface IOrderRequestViewModel {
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
  get(id: string): Promise<Result<OrderRequest, AppError>>;
  findByName(term: string): Promise<Result<OrderRequest[], AppError>>;
  create(payload: CreateOrderRequest): Promise<Result<OrderRequest, AppError>>;
  update(payload: UpdateOrderRequest): Promise<Result<OrderRequest, AppError>>;
  deactivate(id: string): Promise<Result<OrderRequest, AppError>>;
}

export class OrderRequestViewModel implements IOrderRequestViewModel {
  constructor(private readonly service: OrderRequestService) {}

  async list(): Promise<Result<OrderRequest[], AppError>> {
    return await this.service.listAll();
  }

  async listFiltered(params: {
    status?: string;
    fulfillmentStatus?: string;
    customerId?: string;
    from?: string;
    to?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }): Promise<Result<OrderRequest[], AppError>> {
    return await this.service.listFiltered(params);
  }

  async get(id: string): Promise<Result<OrderRequest, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<OrderRequest[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateOrderRequest,
  ): Promise<Result<OrderRequest, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateOrderRequest,
  ): Promise<Result<OrderRequest, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<OrderRequest, AppError>> {
    return await this.service.deactivate(id);
  }
}
