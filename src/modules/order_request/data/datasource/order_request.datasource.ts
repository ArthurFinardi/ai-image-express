import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import {
  type OrderRequestItemRecord,
  OrderRequestModel,
  type OrderRequestRecord,
} from "../model/index.ts";

export interface IOrderRequestDatasource {
  findById(id: string): Promise<Result<OrderRequestModel, AppError>>;
  findByName(term: string): Promise<Result<OrderRequestModel[], AppError>>;
  list(): Promise<Result<OrderRequestModel[], AppError>>;
  insert(
    model: OrderRequestModel,
  ): Promise<Result<OrderRequestModel, AppError>>;
  update(
    model: OrderRequestModel,
  ): Promise<Result<OrderRequestModel, AppError>>;
}

const TABLE = "order_requests";

/**
 * Datasource Supabase para order requests.
 */
export class OrderRequestDatasource implements IOrderRequestDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<OrderRequestModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<OrderRequestModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    if (!data) {
      return result.Error<OrderRequestModel, AppError>(
        createAppError("ORDER_REQUEST_NOT_FOUND", "Solicitacao nao encontrada"),
      ).unwrap();
    }

    return OrderRequestModel.fromRecord(
      normalizeRecord(data as OrderRequestRecord),
    );
  }

  async findByName(
    term: string,
  ): Promise<Result<OrderRequestModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("notes", pattern);

    if (error) {
      return result.Error<OrderRequestModel[], AppError>(
        mapPostgrestError(error),
      )
        .unwrap();
    }

    return mapRecordsToModels(data as OrderRequestRecord[] | null);
  }

  async list(): Promise<Result<OrderRequestModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) {
      return result.Error<OrderRequestModel[], AppError>(
        mapPostgrestError(error),
      )
        .unwrap();
    }

    return mapRecordsToModels(data as OrderRequestRecord[] | null);
  }

  async insert(
    model: OrderRequestModel,
  ): Promise<Result<OrderRequestModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<OrderRequestModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return OrderRequestModel.fromRecord(
      normalizeRecord(data as OrderRequestRecord),
    );
  }

  async update(
    model: OrderRequestModel,
  ): Promise<Result<OrderRequestModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        customer_id: record.customer_id,
        product_id: record.product_id,
        status: record.status,
        amount_cents: record.amount_cents,
        asaas_charge_id: record.asaas_charge_id,
        asaas_invoice_url: record.asaas_invoice_url,
        items: record.items,
        notes: record.notes,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<OrderRequestModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return OrderRequestModel.fromRecord(
      normalizeRecord(data as OrderRequestRecord),
    );
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "ORDER_REQUEST_DATASOURCE_ERROR",
    "Erro no datasource",
    {
      details: { message: error.message, details: error.details },
    },
  );
};

const escapeLikePattern = (term: string): string => {
  return term.trim().replaceAll("%", "\\%").replaceAll("_", "\\_");
};

const normalizeRecord = (
  record: OrderRequestRecord,
): OrderRequestRecord => ({
  ...record,
  items: Array.isArray(record.items)
    ? record.items.map(normalizeItemRecord)
    : [],
});

const normalizeItemRecord = (
  item: OrderRequestItemRecord,
): OrderRequestItemRecord => ({
  product_id: item.product_id,
  title: item.title,
  quantity: item.quantity,
  unit_price_cents: item.unit_price_cents,
  total_price_cents: item.total_price_cents,
});

const mapRecordsToModels = (
  rows: OrderRequestRecord[] | null,
): Result<OrderRequestModel[], AppError> => {
  const models: OrderRequestModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(
      OrderRequestModel.fromRecord(normalizeRecord(record)),
    );
    if (model.isError()) {
      return result.Error<OrderRequestModel[], AppError>(model.ErrorValue())
        .unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<OrderRequestModel[], AppError>(models).unwrap();
};
