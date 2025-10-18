import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { Product } from "../../domain/entities/index.ts";
import { Product as ProductEntity } from "../../domain/entities/index.ts";

export interface ProductRecord {
  id: string;
  title: string;
  description: string;
  price_cents: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Representacao de persistencia para produtos.
 */
export class ProductModel {
  private constructor(private readonly record: ProductRecord) {}

  /**
   * Converte entidade de dominio em modelo de persistencia.
   * Exemplo de uso:
   * ```ts
   * const model = ProductModel.fromEntity(product);
   * ```
   */
  static fromEntity(entity: Product): Result<ProductModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result
      .Success<ProductModel, AppError>(
        new ProductModel({
          id: snapshot.id,
          title: snapshot.title,
          description: snapshot.description,
          price_cents: snapshot.priceCents,
          active: snapshot.active,
          created_at: snapshot.createdAt,
          updated_at: snapshot.updatedAt,
        }),
      )
      .unwrap();
  }

  /**
   * Converte registro do banco em modelo validado.
   * Exemplo de uso:
   * ```ts
   * const model = ProductModel.fromRecord(record);
   * ```
   */
  static fromRecord(record: ProductRecord): Result<ProductModel, AppError> {
    const restored = result.from(
      ProductEntity.restore({
        id: record.id,
        title: record.title,
        description: record.description,
        priceCents: record.price_cents,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<ProductModel, AppError>(
        restored.ErrorValue(),
      ).unwrap();
    }

    return result
      .Success<ProductModel, AppError>(new ProductModel({ ...record }))
      .unwrap();
  }

  /**
   * Converte JSON em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = ProductModel.fromJson(jsonString);
   * ```
   */
  static fromJson(json: string): Result<ProductModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<ProductRecord>(json));
    if (parsed.isError()) {
      return result.Error<ProductModel, AppError>(
        createAppError(
          "PRODUCT_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }
    return ProductModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade de dominio.
   * Exemplo de uso:
   * ```ts
   * const entity = model.toEntity();
   * ```
   */
  toEntity(): Result<Product, AppError> {
    return ProductEntity.restore({
      id: this.record.id,
      title: this.record.title,
      description: this.record.description,
      priceCents: this.record.price_cents,
      active: this.record.active,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
    });
  }

  /**
   * Serializa o modelo para JSON.
   * Exemplo de uso:
   * ```ts
   * const json = model.toJson();
   * ```
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "PRODUCT_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para uso no datasource.
   */
  toRecord(): ProductRecord {
    return { ...this.record };
  }
}
