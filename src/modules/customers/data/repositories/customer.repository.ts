import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateCustomerRequest,
  Customer,
  type UpdateCustomerRequest,
} from "../../domain/entities/index.ts";
import type { ICustomerRepository } from "../../domain/repositories/index.ts";
import type { ICustomerDatasource } from "../datasource/index.ts";
import { CustomerModel } from "../model/index.ts";

/**
 * Repositorio responsavel por traduzir modelos para entidades de clientes.
 */
export class CustomerRepository implements ICustomerRepository {
  constructor(private readonly datasource: ICustomerDatasource) {}

  async findById(id: string): Promise<Result<Customer, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<Customer, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entity = result.from(modelOutcome.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Customer, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async findByName(term: string): Promise<Result<Customer[], AppError>> {
    const modelsOutcome = result.from(await this.datasource.findByName(term));
    if (modelsOutcome.isError()) {
      return result.Error<Customer[], AppError>(modelsOutcome.ErrorValue())
        .unwrap();
    }

    const entities: Customer[] = [];
    for (const model of modelsOutcome.SuccessValue()) {
      const entity = result.from(model.toEntity());
      if (entity.isError()) {
        return result.Error<Customer[], AppError>(entity.ErrorValue())
          .unwrap();
      }
      entities.push(entity.SuccessValue());
    }

    return result.Success<Customer[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<Customer[], AppError>> {
    const modelsOutcome = result.from(await this.datasource.list());
    if (modelsOutcome.isError()) {
      return result.Error<Customer[], AppError>(modelsOutcome.ErrorValue())
        .unwrap();
    }

    const entities: Customer[] = [];
    for (const model of modelsOutcome.SuccessValue()) {
      const entity = result.from(model.toEntity());
      if (entity.isError()) {
        return result.Error<Customer[], AppError>(entity.ErrorValue())
          .unwrap();
      }
      entities.push(entity.SuccessValue());
    }

    return result.Success<Customer[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateCustomerRequest,
  ): Promise<Result<Customer, AppError>> {
    const entityOutcome = result.from(Customer.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      CustomerModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Customer, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Customer, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Customer, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateCustomerRequest,
  ): Promise<Result<Customer, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<Customer, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<Customer, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      CustomerModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Customer, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Customer, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Customer, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<Customer, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<Customer, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<Customer, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      CustomerModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Customer, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Customer, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Customer, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
