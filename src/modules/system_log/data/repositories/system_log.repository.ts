import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateSystemLogRequest,
  SystemLog,
  type SystemLogFilters,
  type SystemLogSnapshot,
  type UpdateSystemLogRequest,
} from "../../domain/index.ts";
import type { ISystemLogRepository } from "../../domain/index.ts";
import type { ISystemLogDatasource } from "../datasource/index.ts";
import { SystemLogModel } from "../model/index.ts";

export class SystemLogRepository implements ISystemLogRepository {
  constructor(private readonly datasource: ISystemLogDatasource) {}

  async findById(id: string): Promise<Result<SystemLog, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<SystemLog, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<SystemLog, AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(term: string): Promise<Result<SystemLog[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<SystemLog[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: SystemLog[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<SystemLog[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<SystemLog[], AppError>(entities).unwrap();
  }

  async findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLog[], AppError>> {
    const listOutcome = result.from(
      await this.datasource.findByFilters(filters),
    );
    if (listOutcome.isError()) {
      return result.Error<SystemLog[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: SystemLog[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<SystemLog[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<SystemLog[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<SystemLog[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<SystemLog[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: SystemLog[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<SystemLog[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<SystemLog[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>> {
    const entityOutcome = result.from(SystemLog.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      SystemLogModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<SystemLog, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persistedOutcome = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persistedOutcome.isError()) {
      return result.Error<SystemLog, AppError>(persistedOutcome.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persistedOutcome.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<SystemLog, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<SystemLog, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<SystemLog, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      SystemLogModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<SystemLog, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<SystemLog, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<SystemLog, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<SystemLog, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<SystemLog, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<SystemLog, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      SystemLogModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<SystemLog, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<SystemLog, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<SystemLog, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async restore(
    snapshot: SystemLogSnapshot,
  ): Promise<Result<SystemLog, AppError>> {
    const entityOutcome = result.from(SystemLog.restore(snapshot));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      SystemLogModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<SystemLog, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persistedOutcome = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persistedOutcome.isError()) {
      return result.Error<SystemLog, AppError>(persistedOutcome.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persistedOutcome.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<SystemLog, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
