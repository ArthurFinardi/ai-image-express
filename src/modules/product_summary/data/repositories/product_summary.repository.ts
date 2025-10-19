import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  type CreateProductSummaryRequest,
  ProductSummary,
  type UpdateProductSummaryRequest,
} from "../../domain/entities/index.ts";
import type { IProductSummaryRepository } from "../../domain/repositories/index.ts";
import type { IProductSummaryDatasource } from "../datasource/index.ts";
import { ProductSummaryModel } from "../model/index.ts";

/**
 * Repositorio que converte dados de persistencia em resumos de produto.
 */
export class ProductSummaryRepository implements IProductSummaryRepository {
  constructor(private readonly datasource: IProductSummaryDatasource) {}

  async findById(id: string): Promise<Result<ProductSummary, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<ProductSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<ProductSummary, AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(
    term: string,
  ): Promise<Result<ProductSummary[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<ProductSummary[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: ProductSummary[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<ProductSummary[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<ProductSummary[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<ProductSummary[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<ProductSummary[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: ProductSummary[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<ProductSummary[], AppError>(
          entityOutcome.ErrorValue(),
        )
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<ProductSummary[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>> {
    const entityOutcome = result.from(ProductSummary.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      ProductSummaryModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<ProductSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<ProductSummary, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<ProductSummary, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateProductSummaryRequest,
  ): Promise<Result<ProductSummary, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<ProductSummary, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<ProductSummary, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      ProductSummaryModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<ProductSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<ProductSummary, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<ProductSummary, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<ProductSummary, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<ProductSummary, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<ProductSummary, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      ProductSummaryModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<ProductSummary, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<ProductSummary, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<ProductSummary, AppError>(entity.ErrorValue())
        .unwrap();
    }

    return entity.unwrap();
  }
}
