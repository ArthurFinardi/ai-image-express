import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { ProductSummary } from "../../domain/entities/index.ts";

export interface ProductSummaryRecord {
  id: string;
  product_id: string;
  title: string;
  active: boolean;
  total_orders: number;
  revenue_cents: number;
  created_at: string;
  updated_at: string;
}

/**
 * Modelo de persistencia para resumos de produto.
 */
export class ProductSummaryModel {
  private constructor(private readonly record: ProductSummaryRecord) {}

  /**
   * Converte entidade em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = ProductSummaryModel.fromEntity(summary);
   * ```
   */
  static fromEntity(
    entity: ProductSummary,
  ): Result<ProductSummaryModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<ProductSummaryModel, AppError>(
      new ProductSummaryModel({
        id: snapshot.id,
        product_id: snapshot.productId,
        title: snapshot.title,
        active: snapshot.active,
        total_orders: snapshot.totalOrders,
        revenue_cents: snapshot.revenueCents,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
      }),
    ).unwrap();
  }

  /**
   * Converte registro em modelo validado.
   * Exemplo de uso:
   * ```ts
   * const model = ProductSummaryModel.fromRecord(record);
   * ```
   */
  static fromRecord(
    record: ProductSummaryRecord,
  ): Result<ProductSummaryModel, AppError> {
    const restored = result.from(
      ProductSummary.restore({
        id: record.id,
        productId: record.product_id,
        title: record.title,
        active: record.active,
        totalOrders: record.total_orders,
        revenueCents: record.revenue_cents,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<ProductSummaryModel, AppError>(restored.ErrorValue())
        .unwrap();
    }

    return result.Success<ProductSummaryModel, AppError>(
      new ProductSummaryModel({ ...record }),
    ).unwrap();
  }

  /**
   * Converte JSON em modelo.
   */
  static fromJson(json: string): Result<ProductSummaryModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<ProductSummaryRecord>(json));
    if (parsed.isError()) {
      return result.Error<ProductSummaryModel, AppError>(
        createAppError(
          "PRODUCT_SUMMARY_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }

    return ProductSummaryModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade.
   */
  toEntity(): Result<ProductSummary, AppError> {
    return ProductSummary.restore({
      id: this.record.id,
      productId: this.record.product_id,
      title: this.record.title,
      active: this.record.active,
      totalOrders: this.record.total_orders,
      revenueCents: this.record.revenue_cents,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
    });
  }

  /**
   * Serializa modelo em JSON.
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "PRODUCT_SUMMARY_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta do modelo.
   */
  toRecord(): ProductSummaryRecord {
    return { ...this.record };
  }
}
