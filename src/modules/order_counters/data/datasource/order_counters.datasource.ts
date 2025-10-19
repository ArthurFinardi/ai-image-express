import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import {
  OrderCountersModel,
  type OrderCountersRecord,
} from "../model/index.ts";

export interface IOrderCountersDatasource {
  findById(id: string): Promise<Result<OrderCountersModel, AppError>>;
  findByName(term: string): Promise<Result<OrderCountersModel[], AppError>>;
  list(): Promise<Result<OrderCountersModel[], AppError>>;
  insert(
    model: OrderCountersModel,
  ): Promise<Result<OrderCountersModel, AppError>>;
  update(
    model: OrderCountersModel,
  ): Promise<Result<OrderCountersModel, AppError>>;
}

const TABLE = "order_counters";

/**
 * Datasource Supabase para contadores de pedidos.
 */
export class OrderCountersDatasource implements IOrderCountersDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<OrderCountersModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<OrderCountersModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    if (!data) {
      return result.Error<OrderCountersModel, AppError>(
        createAppError("ORDER_COUNTERS_NOT_FOUND", "Contador nao encontrado"),
      ).unwrap();
    }

    return OrderCountersModel.fromRecord(data as OrderCountersRecord);
  }

  async findByName(
    term: string,
  ): Promise<Result<OrderCountersModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("status", pattern);

    if (error) {
      return result.Error<OrderCountersModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as OrderCountersRecord[] | null);
  }

  async list(): Promise<Result<OrderCountersModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("status", { ascending: true });

    if (error) {
      return result.Error<OrderCountersModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as OrderCountersRecord[] | null);
  }

  async insert(
    model: OrderCountersModel,
  ): Promise<Result<OrderCountersModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<OrderCountersModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return OrderCountersModel.fromRecord(data as OrderCountersRecord);
  }

  async update(
    model: OrderCountersModel,
  ): Promise<Result<OrderCountersModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        status: record.status,
        total_orders: record.total_orders,
        total_amount_cents: record.total_amount_cents,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<OrderCountersModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return OrderCountersModel.fromRecord(data as OrderCountersRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "ORDER_COUNTERS_DATASOURCE_ERROR",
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
  rows: OrderCountersRecord[] | null,
): Result<OrderCountersModel[], AppError> => {
  const models: OrderCountersModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(OrderCountersModel.fromRecord(record));
    if (model.isError()) {
      return result.Error<OrderCountersModel[], AppError>(model.ErrorValue())
        .unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<OrderCountersModel[], AppError>(models).unwrap();
};
