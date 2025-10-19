import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { CustomerSummary } from "../../domain/entities/index.ts";

export interface CustomerSummaryRecord {
  id: string;
  customer_id: string;
  name: string;
  email: string;
  total_orders: number;
  last_order_at: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Modelo de persistencia para resumos de clientes.
 */
export class CustomerSummaryModel {
  private constructor(private readonly record: CustomerSummaryRecord) {}

  /**
   * Converte entidade em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = CustomerSummaryModel.fromEntity(summary);
   * ```
   */
  static fromEntity(
    entity: CustomerSummary,
  ): Result<CustomerSummaryModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<CustomerSummaryModel, AppError>(
      new CustomerSummaryModel({
        id: snapshot.id,
        customer_id: snapshot.customerId,
        name: snapshot.name,
        email: snapshot.email,
        total_orders: snapshot.totalOrders,
        last_order_at: snapshot.lastOrderAt,
        active: snapshot.active,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
      }),
    ).unwrap();
  }

  /**
   * Converte registro em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = CustomerSummaryModel.fromRecord(record);
   * ```
   */
  static fromRecord(
    record: CustomerSummaryRecord,
  ): Result<CustomerSummaryModel, AppError> {
    const restored = result.from(
      CustomerSummary.restore({
        id: record.id,
        customerId: record.customer_id,
        name: record.name,
        email: record.email,
        totalOrders: record.total_orders,
        lastOrderAt: record.last_order_at,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<CustomerSummaryModel, AppError>(restored.ErrorValue())
        .unwrap();
    }

    return result.Success<CustomerSummaryModel, AppError>(
      new CustomerSummaryModel({ ...record }),
    ).unwrap();
  }

  /**
   * Converte JSON em modelo.
   */
  static fromJson(json: string): Result<CustomerSummaryModel, AppError> {
    const parsed = result.from(
      jsonHelper.fromJson<CustomerSummaryRecord>(json),
    );
    if (parsed.isError()) {
      return result.Error<CustomerSummaryModel, AppError>(
        createAppError(
          "CUSTOMER_SUMMARY_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }

    return CustomerSummaryModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade de dominio.
   */
  toEntity(): Result<CustomerSummary, AppError> {
    return CustomerSummary.restore({
      id: this.record.id,
      customerId: this.record.customer_id,
      name: this.record.name,
      email: this.record.email,
      totalOrders: this.record.total_orders,
      lastOrderAt: this.record.last_order_at,
      active: this.record.active,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
    });
  }

  /**
   * Serializa modelo para JSON.
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "CUSTOMER_SUMMARY_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta do modelo.
   */
  toRecord(): CustomerSummaryRecord {
    return { ...this.record };
  }
}
