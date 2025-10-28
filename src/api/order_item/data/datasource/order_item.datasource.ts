import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import { OrderItemModel, type OrderItemRecord } from "../model/index.ts";

export interface IOrderItemDatasource {
  findById(id: string): Promise<Result<OrderItemModel, AppError>>;
  findByName(term: string): Promise<Result<OrderItemModel[], AppError>>;
  list(): Promise<Result<OrderItemModel[], AppError>>;
  findByOrderId(orderId: string): Promise<Result<OrderItemModel[], AppError>>;
  insert(model: OrderItemModel): Promise<Result<OrderItemModel, AppError>>;
  update(model: OrderItemModel): Promise<Result<OrderItemModel, AppError>>;
}

const TABLE = "order_items";

/**
 * Datasource Supabase para itens de pedido.
 */
export class OrderItemDatasource implements IOrderItemDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<OrderItemModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<OrderItemModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    if (!data) {
      return result.Error<OrderItemModel, AppError>(
        createAppError("ORDER_ITEM_NOT_FOUND", "Item nao encontrado"),
      ).unwrap();
    }

    return OrderItemModel.fromRecord(data as OrderItemRecord);
  }

  async findByName(term: string): Promise<Result<OrderItemModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("title", pattern);

    if (error) {
      return result.Error<OrderItemModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as OrderItemRecord[]);
  }

  async list(): Promise<Result<OrderItemModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: true });

    if (error) {
      return result.Error<OrderItemModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as OrderItemRecord[]);
  }

  async findByOrderId(
    orderId: string,
  ): Promise<Result<OrderItemModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("order_id", orderId)
      .eq("active", true)
      .order("created_at", { ascending: true });

    if (error) {
      return result.Error<OrderItemModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as OrderItemRecord[]);
  }

  async insert(
    model: OrderItemModel,
  ): Promise<Result<OrderItemModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<OrderItemModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return OrderItemModel.fromRecord(data as OrderItemRecord);
  }

  async update(
    model: OrderItemModel,
  ): Promise<Result<OrderItemModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        order_id: record.order_id,
        product_id: record.product_id,
        title: record.title,
        quantity: record.quantity,
        unit_price_cents: record.unit_price_cents,
        total_price_cents: record.total_price_cents,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<OrderItemModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return OrderItemModel.fromRecord(data as OrderItemRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "ORDER_ITEM_DATASOURCE_ERROR",
    "Erro no datasource",
    {
      details: { message: error.message, details: error.details },
    },
  );
};

const escapeLikePattern = (term: string): string => {
  return term.trim().replaceAll("%", "\\%").replaceAll("_", "\\_");
};

const mapRecordsToModels = (
  rows: OrderItemRecord[] | null,
): Result<OrderItemModel[], AppError> => {
  const models: OrderItemModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(OrderItemModel.fromRecord(record));
    if (model.isError()) {
      return result.Error<OrderItemModel[], AppError>(model.ErrorValue())
        .unwrap();
    }
    models.push(model.SuccessValue());
  }

  return result.Success<OrderItemModel[], AppError>(models).unwrap();
};
