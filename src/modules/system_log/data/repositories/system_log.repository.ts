import {
  type AppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import {
  SystemLog,
  type CreateSystemLogRequest,
  type SystemLogFilters,
  type SystemLogSnapshot,
  type SystemLogLevel,
  type UpdateSystemLogRequest,
} from "../../domain/index.ts";
import type { ISystemLogRepository } from "../../domain/index.ts";
import type {
  ISystemLogDatasource,
} from "../datasource/index.ts";
import { SystemLogModel } from "../model/index.ts";

export class SystemLogRepository implements ISystemLogRepository {
  constructor(private readonly datasource: ISystemLogDatasource) {}

  async findById(id: string): Promise<Result<SystemLog, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return modelOutcome.unwrap();
    }
    return mapModelToEntity(modelOutcome.SuccessValue());
  }

  async findByName(term: string): Promise<Result<SystemLog[], AppError>> {
    const modelsOutcome = result.from(await this.datasource.findByName(term));
    if (modelsOutcome.isError()) {
      return modelsOutcome.unwrap();
    }
    return mapModelsToEntities(modelsOutcome.SuccessValue());
  }

  async findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLog[], AppError>> {
    const modelsOutcome = result.from(
      await this.datasource.findByFilters(filters),
    );
    if (modelsOutcome.isError()) {
      return modelsOutcome.unwrap();
    }
    return mapModelsToEntities(modelsOutcome.SuccessValue());
  }

  async list(): Promise<Result<SystemLog[], AppError>> {
    const modelsOutcome = result.from(await this.datasource.list());
    if (modelsOutcome.isError()) {
      return modelsOutcome.unwrap();
    }
    return mapModelsToEntities(modelsOutcome.SuccessValue());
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
      return modelOutcome.unwrap();
    }

    const persistedOutcome = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persistedOutcome.isError()) {
      return persistedOutcome.unwrap();
    }

    return mapModelToEntity(persistedOutcome.SuccessValue());
  }

  async update(
    payload: UpdateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>> {
    const currentOutcome = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentOutcome.isError()) {
      return currentOutcome.unwrap();
    }

    const currentEntityOutcome = mapModelToEntity(
      currentOutcome.SuccessValue(),
    );
    if (currentEntityOutcome.isError()) {
      return currentEntityOutcome.unwrap();
    }

    const updatedEntityOutcome = result.from(
      currentEntityOutcome.SuccessValue().update(payload),
    );
    if (updatedEntityOutcome.isError()) {
      return updatedEntityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      SystemLogModel.fromEntity(updatedEntityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return modelOutcome.unwrap();
    }

    const persistedOutcome = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persistedOutcome.isError()) {
      return persistedOutcome.unwrap();
    }

    return mapModelToEntity(persistedOutcome.SuccessValue());
  }

  async deactivate(id: string): Promise<Result<SystemLog, AppError>> {
    const currentOutcome = result.from(await this.datasource.findById(id));
    if (currentOutcome.isError()) {
      return currentOutcome.unwrap();
    }

    const currentEntityOutcome = mapModelToEntity(
      currentOutcome.SuccessValue(),
    );
    if (currentEntityOutcome.isError()) {
      return currentEntityOutcome.unwrap();
    }

    const updatedEntityOutcome = result.from(
      currentEntityOutcome.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntityOutcome.isError()) {
      return updatedEntityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      SystemLogModel.fromEntity(updatedEntityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return modelOutcome.unwrap();
    }

    const persistedOutcome = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persistedOutcome.isError()) {
      return persistedOutcome.unwrap();
    }

    return mapModelToEntity(persistedOutcome.SuccessValue());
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
      return modelOutcome.unwrap();
    }
    const persistedOutcome = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persistedOutcome.isError()) {
      return persistedOutcome.unwrap();
    }
    return mapModelToEntity(persistedOutcome.SuccessValue());
  }
}

const mapModelToEntity = (
  model: SystemLogModel,
): Result<SystemLog, AppError> => {
  const record = model.toRecord();
  const restored = SystemLog.restore({
    id: record.id,
    level: record.level as SystemLogLevel,
    source: record.source,
    message: record.message,
    meta: isRecord(record.meta) ? { ...record.meta } : null,
    active: record.active,
    createdAt: record.created_at,
  });
  if (restored.isError()) {
    return restored.unwrap();
  }
  return restored;
};

const mapModelsToEntities = (
  models: SystemLogModel[],
): Result<SystemLog[], AppError> => {
  const entities: SystemLog[] = [];
  for (const model of models ?? []) {
    const entityOutcome = mapModelToEntity(model);
    if (entityOutcome.isError()) {
      return result.Error<SystemLog[], AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }
    entities.push(entityOutcome.SuccessValue());
  }
  return result.Success<SystemLog[], AppError>(entities).unwrap();
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return value !== null && typeof value === "object" && !Array.isArray(value);
};
