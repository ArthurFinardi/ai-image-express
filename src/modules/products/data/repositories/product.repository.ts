import { type AppError, type Result, result } from "../../../../core/index.ts";
import { Product } from "../../domain/entities/index.ts";
import type {
  CreateProductRequest,
  UpdateProductRequest,
} from "../../domain/entities/index.ts";
import type { IProductRepository } from "../../domain/repositories/index.ts";
import type { IProductDatasource } from "../datasource/index.ts";
import { ProductModel } from "../model/index.ts";

/**
 * Repositorio responsavel por traduzir modelos do datasource em entidades de dominio.
 */
export class ProductRepository implements IProductRepository {
  constructor(private readonly dataSource: IProductDatasource) {}

  async findById(id: string): Promise<Result<Product, AppError>> {
    const modelOutcome = result.from(await this.dataSource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<Product, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<Product, AppError>(entityOutcome.ErrorValue())
        .unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(name: string): Promise<Result<Product[], AppError>> {
    const listOutcome = result.from(await this.dataSource.findByName(name));
    if (listOutcome.isError()) {
      return result.Error<Product[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: Product[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<Product[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<Product[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<Product[], AppError>> {
    const listOutcome = result.from(await this.dataSource.list());
    if (listOutcome.isError()) {
      return result.Error<Product[], AppError>(listOutcome.ErrorValue())
        .unwrap();
    }

    const entities: Product[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<Product[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      entities.push(entityOutcome.SuccessValue());
    }

    return result.Success<Product[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateProductRequest,
  ): Promise<Result<Product, AppError>> {
    const entityOutcome = result.from(Product.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      ProductModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Product, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.dataSource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Product, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Product, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateProductRequest,
  ): Promise<Result<Product, AppError>> {
    const currentModel = result.from(
      await this.dataSource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<Product, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<Product, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      ProductModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Product, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.dataSource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Product, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Product, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<Product, AppError>> {
    const currentModel = result.from(await this.dataSource.findById(id));
    if (currentModel.isError()) {
      return result.Error<Product, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<Product, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      ProductModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Product, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.dataSource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Product, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Product, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
