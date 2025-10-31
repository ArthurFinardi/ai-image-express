import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import {
  OrderRequest,
  type OrderRequestItem,
} from "../../domain/entities/index.ts";

export interface OrderRequestItemRecord {
  product_id: string;
  title: string;
  quantity: number;
  unit_price_cents: number;
  total_price_cents: number;
}

export interface OrderRequestRecord {
  id: string;
  customer_id: string;
  product_id: string;
  status: string;
  amount_cents: number;
  asaas_charge_id: string | null;
  asaas_invoice_url: string | null;
  items: OrderRequestItemRecord[];
  notes: string | null;
  fulfillment_status: string | null;
  assigned_agent_id: string | null;
  due_at: string | null;
  progress: number | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Modelo de persistencia para order requests.
 */
export class OrderRequestModel {
  private constructor(private readonly record: OrderRequestRecord) {}

  /**
   * Converte entidade em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = OrderRequestModel.fromEntity(order);
   * ```
   */
  static fromEntity(
    entity: OrderRequest,
  ): Result<OrderRequestModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<OrderRequestModel, AppError>(
      new OrderRequestModel({
        id: snapshot.id,
        customer_id: snapshot.customerId,
        product_id: snapshot.productId,
        status: snapshot.status,
        amount_cents: snapshot.amountCents,
        asaas_charge_id: snapshot.asaasChargeId,
        asaas_invoice_url: snapshot.asaasInvoiceUrl,
        items: snapshot.items.map(toRecordItem),
        notes: snapshot.notes,
        fulfillment_status: snapshot.fulfillmentStatus ?? null,
        assigned_agent_id: snapshot.assignedAgentId ?? null,
        due_at: snapshot.dueAt ?? null,
        progress: snapshot.progress ?? null,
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
   * const model = OrderRequestModel.fromRecord(record);
   * ```
   */
  static fromRecord(
    record: OrderRequestRecord,
  ): Result<OrderRequestModel, AppError> {
    const restored = result.from(
      OrderRequest.restore({
        id: record.id,
        customerId: record.customer_id,
        productId: record.product_id,
        status: record.status as OrderRequest["status"],
        amountCents: record.amount_cents,
        asaasChargeId: record.asaas_charge_id,
        asaasInvoiceUrl: record.asaas_invoice_url,
        items: record.items.map(fromRecordItem),
        notes: record.notes,
        fulfillmentStatus: (record.fulfillment_status ?? null) as
          | OrderRequest["fulfillmentStatus"]
          | null,
        assignedAgentId: record.assigned_agent_id,
        dueAt: record.due_at,
        progress: record.progress ?? undefined,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<OrderRequestModel, AppError>(restored.ErrorValue())
        .unwrap();
    }

    return result.Success<OrderRequestModel, AppError>(
      new OrderRequestModel({ ...record }),
    ).unwrap();
  }

  /**
   * Converte JSON em modelo.
   */
  static fromJson(json: string): Result<OrderRequestModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<OrderRequestRecord>(json));
    if (parsed.isError()) {
      return result.Error<OrderRequestModel, AppError>(
        createAppError(
          "ORDER_REQUEST_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }

    return OrderRequestModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade.
   */
  toEntity(): Result<OrderRequest, AppError> {
    return OrderRequest.restore({
      id: this.record.id,
      customerId: this.record.customer_id,
      productId: this.record.product_id,
      status: this.record.status as OrderRequest["status"],
      amountCents: this.record.amount_cents,
      asaasChargeId: this.record.asaas_charge_id,
      asaasInvoiceUrl: this.record.asaas_invoice_url,
      items: this.record.items.map(fromRecordItem),
      notes: this.record.notes,
      fulfillmentStatus: (this.record.fulfillment_status ?? null) as
        | OrderRequest["fulfillmentStatus"]
        | null,
      assignedAgentId: this.record.assigned_agent_id,
      dueAt: this.record.due_at,
      progress: this.record.progress ?? undefined,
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
          "ORDER_REQUEST_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para persistencia.
   */
  toRecord(): OrderRequestRecord {
    return {
      ...this.record,
      items: this.record.items.map((item) => ({ ...item })),
    };
  }
}

const toRecordItem = (item: OrderRequestItem): OrderRequestItemRecord => ({
  product_id: item.productId,
  title: item.title,
  quantity: item.quantity,
  unit_price_cents: item.unitPriceCents,
  total_price_cents: item.totalPriceCents,
});

const fromRecordItem = (
  item: OrderRequestItemRecord,
): OrderRequestItem => ({
  productId: item.product_id,
  title: item.title,
  quantity: item.quantity,
  unitPriceCents: item.unit_price_cents,
  totalPriceCents: item.total_price_cents,
});
