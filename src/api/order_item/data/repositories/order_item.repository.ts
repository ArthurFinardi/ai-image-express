import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateOrderItemRequest,
  OrderItem,
  type UpdateOrderItemRequest,
} from "../../domain/entities/index.ts";
import type { IOrderItemRepository } from "../../domain/repositories/index.ts";
import type { IOrderItemDatasource } from "../datasource/index.ts";
import { OrderItemModel } from "../model/index.ts";

/**
 * Repositorio que converte modelos em entidades de order item.
 */
export class OrderItemRepository implements IOrderItemRepository {
  constructor(private readonly datasource: IOrderItemDatasource) {}

  async findById(id: string): Promise<Result<OrderItem, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<OrderItem, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<OrderItem, AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(term: string): Promise<Result<OrderItem[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<OrderItem[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: OrderItem[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entity = result.from(model.toEntity());
      if (entity.isError()) {
        return result.Error<OrderItem[], AppError>(entity.ErrorValue())
          .unwrap();
      }
      entities.push(entity.SuccessValue());
    }

    return result.Success<OrderItem[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<OrderItem[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<OrderItem[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: OrderItem[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entity = result.from(model.toEntity());
      if (entity.isError()) {
        return result.Error<OrderItem[], AppError>(entity.ErrorValue())
          .unwrap();
      }
      entities.push(entity.SuccessValue());
    }

    return result.Success<OrderItem[], AppError>(entities).unwrap();
  }

  async findByOrderId(orderId: string): Promise<Result<OrderItem[], AppError>> {
    const listOutcome = result.from(
      await this.datasource.findByOrderId(orderId),
    );
    if (listOutcome.isError()) {
      return result.Error<OrderItem[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: OrderItem[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entity = result.from(model.toEntity());
      if (entity.isError()) {
        return result.Error<OrderItem[], AppError>(entity.ErrorValue())
          .unwrap();
      }
      entities.push(entity.SuccessValue());
    }

    return result.Success<OrderItem[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateOrderItemRequest,
  ): Promise<Result<OrderItem, AppError>> {
    const entityOutcome = result.from(OrderItem.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      OrderItemModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderItem, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderItem, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderItem, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateOrderItemRequest,
  ): Promise<Result<OrderItem, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<OrderItem, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<OrderItem, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      OrderItemModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderItem, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderItem, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderItem, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<OrderItem, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<OrderItem, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<OrderItem, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      OrderItemModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<OrderItem, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<OrderItem, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<OrderItem, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
