import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateCustomerSummaryRequest,
  CustomerSummary,
  type UpdateCustomerSummaryRequest,
} from "../../domain/entities/index.ts";
import type { ICustomerSummaryRepository } from "../../domain/repositories/index.ts";
import type { ICustomerSummaryDatasource } from "../datasource/index.ts";
import { CustomerSummaryModel } from "../model/index.ts";

/**
 * Repositorio que traduz modelos em resumos de cliente.
 */
export class CustomerSummaryRepository implements ICustomerSummaryRepository {
  constructor(private readonly datasource: ICustomerSummaryDatasource) {}

  async findById(id: string): Promise<Result<CustomerSummary, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<CustomerSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<CustomerSummary, AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(
    term: string,
  ): Promise<Result<CustomerSummary[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<CustomerSummary[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: CustomerSummary[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<CustomerSummary[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<CustomerSummary[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<CustomerSummary[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<CustomerSummary[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: CustomerSummary[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<CustomerSummary[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<CustomerSummary[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>> {
    const entityOutcome = result.from(CustomerSummary.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      CustomerSummaryModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<CustomerSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<CustomerSummary, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<CustomerSummary, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<CustomerSummary, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<CustomerSummary, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      CustomerSummaryModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<CustomerSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<CustomerSummary, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<CustomerSummary, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<CustomerSummary, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<CustomerSummary, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<CustomerSummary, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      CustomerSummaryModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<CustomerSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<CustomerSummary, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<CustomerSummary, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }
}
