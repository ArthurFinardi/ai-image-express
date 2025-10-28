import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateOrderRequest,
  OrderRequest,
  UpdateOrderRequest,
} from "../entities/index.ts";
import type { IOrderRequestRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para solicitacoes de pedido.
 * Exemplo de uso:
 * ```ts
 * const created = result.from(await service.create(payload));
 * ```
 */
export interface OrderRequestService {
  getById(id: string): Promise<Result<OrderRequest, AppError>>;
  getByName(term: string): Promise<Result<OrderRequest[], AppError>>;
  listAll(): Promise<Result<OrderRequest[], AppError>>;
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

/**
 * Implementacao padrao do servico de pedidos.
 */
export class OrderRequestServiceImpl implements OrderRequestService {
  constructor(private readonly repository: IOrderRequestRepository) {}

  async getById(id: string): Promise<Result<OrderRequest, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<OrderRequest, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<OrderRequest[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<OrderRequest[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<OrderRequest[], AppError>> {
    return await this.repository.list();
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
    return await this.repository.listFiltered(params);
  }

  async create(
    payload: CreateOrderRequest,
  ): Promise<Result<OrderRequest, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateOrderRequest,
  ): Promise<Result<OrderRequest, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<OrderRequest, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<OrderRequest, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<OrderRequest, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("ORDER_REQUEST_INVALID_TERM", "Termo obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
