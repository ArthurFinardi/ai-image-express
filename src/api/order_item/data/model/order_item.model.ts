import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { OrderItem } from "../../domain/entities/index.ts";

export interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string;
  title: string;
  quantity: number;
  unit_price_cents: number;
  total_price_cents: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Modelo de persistencia para itens de pedido.
 */
export class OrderItemModel {
  private constructor(private readonly record: OrderItemRecord) {}

  /**
   * Converte entidade de dominio em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = OrderItemModel.fromEntity(orderItem);
   * ```
   */
  static fromEntity(entity: OrderItem): Result<OrderItemModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<OrderItemModel, AppError>(
      new OrderItemModel({
        id: snapshot.id,
        order_id: snapshot.orderId,
        product_id: snapshot.productId,
        title: snapshot.title,
        quantity: snapshot.quantity,
        unit_price_cents: snapshot.unitPriceCents,
        total_price_cents: snapshot.totalPriceCents,
        active: snapshot.active,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
      }),
    ).unwrap();
  }

  /**
   * Converte registro em modelo com validacao de dominio.
   * Exemplo de uso:
   * ```ts
   * const model = OrderItemModel.fromRecord(record);
   * ```
   */
  static fromRecord(record: OrderItemRecord): Result<OrderItemModel, AppError> {
    const restored = result.from(
      OrderItem.restore({
        id: record.id,
        orderId: record.order_id,
        productId: record.product_id,
        title: record.title,
        quantity: record.quantity,
        unitPriceCents: record.unit_price_cents,
        totalPriceCents: record.total_price_cents,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<OrderItemModel, AppError>(restored.ErrorValue())
        .unwrap();
    }

    return result.Success<OrderItemModel, AppError>(
      new OrderItemModel({ ...record }),
    ).unwrap();
  }

  /**
   * Converte JSON para modelo.
   * Exemplo de uso:
   * ```ts
   * const model = OrderItemModel.fromJson(jsonString);
   * ```
   */
  static fromJson(json: string): Result<OrderItemModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<OrderItemRecord>(json));
    if (parsed.isError()) {
      return result.Error<OrderItemModel, AppError>(
        createAppError(
          "ORDER_ITEM_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }

    return OrderItemModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade.
   * Exemplo de uso:
   * ```ts
   * const entity = result.from(model.toEntity());
   * ```
   */
  toEntity(): Result<OrderItem, AppError> {
    return OrderItem.restore({
      id: this.record.id,
      orderId: this.record.order_id,
      productId: this.record.product_id,
      title: this.record.title,
      quantity: this.record.quantity,
      unitPriceCents: this.record.unit_price_cents,
      totalPriceCents: this.record.total_price_cents,
      active: this.record.active,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
    });
  }

  /**
   * Serializa modelo para JSON.
   * Exemplo de uso:
   * ```ts
   * const json = result.from(model.toJson());
   * ```
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "ORDER_ITEM_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para persistencia.
   */
  toRecord(): OrderItemRecord {
    return { ...this.record };
  }
}
