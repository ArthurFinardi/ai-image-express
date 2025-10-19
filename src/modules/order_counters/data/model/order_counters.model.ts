import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { OrderCounters } from "../../domain/entities/index.ts";

export interface OrderCountersRecord {
  id: string;
  status: string;
  total_orders: number;
  total_amount_cents: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Modelo de persistencia para contadores de pedidos.
 */
export class OrderCountersModel {
  private constructor(private readonly record: OrderCountersRecord) {}

  /**
   * Converte entidade em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = OrderCountersModel.fromEntity(counters);
   * ```
   */
  static fromEntity(
    entity: OrderCounters,
  ): Result<OrderCountersModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<OrderCountersModel, AppError>(
      new OrderCountersModel({
        id: snapshot.id,
        status: snapshot.status,
        total_orders: snapshot.totalOrders,
        total_amount_cents: snapshot.totalAmountCents,
        active: snapshot.active,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
      }),
    ).unwrap();
  }

  /**
   * Converte registro em modelo validado.
   * Exemplo de uso:
   * ```ts
   * const model = OrderCountersModel.fromRecord(record);
   * ```
   */
  static fromRecord(
    record: OrderCountersRecord,
  ): Result<OrderCountersModel, AppError> {
    const restored = result.from(
      OrderCounters.restore({
        id: record.id,
        status: record.status as OrderCounters["status"],
        totalOrders: record.total_orders,
        totalAmountCents: record.total_amount_cents,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<OrderCountersModel, AppError>(restored.ErrorValue())
        .unwrap();
    }

    return result.Success<OrderCountersModel, AppError>(
      new OrderCountersModel({ ...record }),
    ).unwrap();
  }

  /**
   * Converte JSON em modelo.
   */
  static fromJson(json: string): Result<OrderCountersModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<OrderCountersRecord>(json));
    if (parsed.isError()) {
      return result.Error<OrderCountersModel, AppError>(
        createAppError(
          "ORDER_COUNTERS_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }

    return OrderCountersModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade.
   */
  toEntity(): Result<OrderCounters, AppError> {
    return OrderCounters.restore({
      id: this.record.id,
      status: this.record.status as OrderCounters["status"],
      totalOrders: this.record.total_orders,
      totalAmountCents: this.record.total_amount_cents,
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
          "ORDER_COUNTERS_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para persistencia.
   */
  toRecord(): OrderCountersRecord {
    return { ...this.record };
  }
}
