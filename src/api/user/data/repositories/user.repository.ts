import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateUserRequest,
  type UpdateUserRequest,
  User,
} from "../../domain/entities/index.ts";
import type { IUserRepository } from "../../domain/repositories/index.ts";
import type { IUserDatasource } from "../datasource/index.ts";
import { UserModel } from "../model/index.ts";

/**
 * Repositorio que converte dados persistidos em entidades User.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly datasource: IUserDatasource) {}

  async findById(id: string): Promise<Result<User, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<User, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<User, AppError>(entityOutcome.ErrorValue()).unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByEmail(email: string): Promise<Result<User, AppError>> {
    const modelOutcome = result.from(await this.datasource.findByEmail(email));
    if (modelOutcome.isError()) {
      return result.Error<User, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<User, AppError>(entityOutcome.ErrorValue()).unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(term: string): Promise<Result<User[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<User[], AppError>(listOutcome.ErrorValue()).unwrap();
    }

    const users: User[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<User[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      users.push(entityOutcome.SuccessValue());
    }

    return result.Success<User[], AppError>(users).unwrap();
  }

  async list(): Promise<Result<User[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<User[], AppError>(listOutcome.ErrorValue()).unwrap();
    }

    const users: User[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<User[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      users.push(entityOutcome.SuccessValue());
    }

    return result.Success<User[], AppError>(users).unwrap();
  }

  async create(
    payload: CreateUserRequest,
  ): Promise<Result<User, AppError>> {
    const entityOutcome = result.from(User.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      UserModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<User, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<User, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<User, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateUserRequest,
  ): Promise<Result<User, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<User, AppError>(currentModel.ErrorValue()).unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<User, AppError>(currentEntity.ErrorValue()).unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      UserModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<User, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<User, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<User, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<User, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<User, AppError>(currentModel.ErrorValue()).unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<User, AppError>(currentEntity.ErrorValue()).unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      UserModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<User, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<User, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<User, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
