import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateOrderCountersRequest,
  OrderCounters,
  type UpdateOrderCountersRequest,
} from "../../domain/entities/index.ts";
import type { IOrderCountersRepository } from "../../domain/repositories/index.ts";
import type { IOrderCountersDatasource } from "../datasource/index.ts";
import { OrderCountersModel } from "../model/index.ts";

/**
 * Repositorio que converte dados de persistencia em contadores de pedidos.
 */
export class OrderCountersRepository implements IOrderCountersRepository {
  constructor(private readonly datasource: IOrderCountersDatasource) {}

  async findById(id: string): Promise<Result<OrderCounters, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<OrderCounters, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<OrderCounters, AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(term: string): Promise<Result<OrderCounters[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<OrderCounters[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: OrderCounters[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<OrderCounters[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<OrderCounters[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<OrderCounters[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<OrderCounters[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: OrderCounters[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<OrderCounters[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<OrderCounters[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>> {
    const entityOutcome = result.from(OrderCounters.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      OrderCountersModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderCounters, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderCounters, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderCounters, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateOrderCountersRequest,
  ): Promise<Result<OrderCounters, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<OrderCounters, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<OrderCounters, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      OrderCountersModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderCounters, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderCounters, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderCounters, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<OrderCounters, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<OrderCounters, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<OrderCounters, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      OrderCountersModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderCounters, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderCounters, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderCounters, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }
}
