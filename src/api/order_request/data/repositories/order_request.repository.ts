import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateOrderRequest,
  OrderRequest,
  type UpdateOrderRequest,
} from "../../domain/entities/index.ts";
import type { IOrderRequestRepository } from "../../domain/repositories/index.ts";
import type { IOrderRequestDatasource } from "../datasource/index.ts";
import { OrderRequestModel } from "../model/index.ts";

/**
 * Repositorio para solicitacoes de pedido.
 */
export class OrderRequestRepository implements IOrderRequestRepository {
  constructor(private readonly datasource: IOrderRequestDatasource) {}

  async findById(id: string): Promise<Result<OrderRequest, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<OrderRequest, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<OrderRequest, AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(term: string): Promise<Result<OrderRequest[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<OrderRequest[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: OrderRequest[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<OrderRequest[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<OrderRequest[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<OrderRequest[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<OrderRequest[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: OrderRequest[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<OrderRequest[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<OrderRequest[], AppError>(entities).unwrap();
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
    const listOutcome = result.from(await this.datasource.listFiltered(params));
    if (listOutcome.isError()) {
      return result.Error<OrderRequest[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }
    const entities: OrderRequest[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<OrderRequest[], AppError>(
          entityOutcome.ErrorValue(),
        ).unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }
    return result.Success<OrderRequest[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateOrderRequest,
  ): Promise<Result<OrderRequest, AppError>> {
    const entityOutcome = result.from(OrderRequest.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      OrderRequestModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderRequest, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderRequest, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderRequest, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateOrderRequest,
  ): Promise<Result<OrderRequest, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<OrderRequest, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<OrderRequest, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      OrderRequestModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderRequest, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderRequest, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderRequest, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<OrderRequest, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<OrderRequest, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<OrderRequest, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      OrderRequestModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderRequest, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderRequest, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderRequest, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
