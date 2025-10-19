import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import {
  CustomerSummaryModel,
  type CustomerSummaryRecord,
} from "../model/index.ts";

export interface ICustomerSummaryDatasource {
  findById(id: string): Promise<Result<CustomerSummaryModel, AppError>>;
  findByName(term: string): Promise<Result<CustomerSummaryModel[], AppError>>;
  list(): Promise<Result<CustomerSummaryModel[], AppError>>;
  insert(
    model: CustomerSummaryModel,
  ): Promise<Result<CustomerSummaryModel, AppError>>;
  update(
    model: CustomerSummaryModel,
  ): Promise<Result<CustomerSummaryModel, AppError>>;
}

const TABLE = "customer_summary";

/**
 * Datasource Supabase para resumos de clientes.
 */
export class CustomerSummaryDatasource implements ICustomerSummaryDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<CustomerSummaryModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<CustomerSummaryModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    if (!data) {
      return result.Error<CustomerSummaryModel, AppError>(
        createAppError("CUSTOMER_SUMMARY_NOT_FOUND", "Resumo nao encontrado"),
      ).unwrap();
    }

    return CustomerSummaryModel.fromRecord(data as CustomerSummaryRecord);
  }

  async findByName(
    term: string,
  ): Promise<Result<CustomerSummaryModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("name", pattern);

    if (error) {
      return result.Error<CustomerSummaryModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as CustomerSummaryRecord[] | null);
  }

  async list(): Promise<Result<CustomerSummaryModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("name", { ascending: true });

    if (error) {
      return result.Error<CustomerSummaryModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as CustomerSummaryRecord[] | null);
  }

  async insert(
    model: CustomerSummaryModel,
  ): Promise<Result<CustomerSummaryModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<CustomerSummaryModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return CustomerSummaryModel.fromRecord(data as CustomerSummaryRecord);
  }

  async update(
    model: CustomerSummaryModel,
  ): Promise<Result<CustomerSummaryModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        customer_id: record.customer_id,
        name: record.name,
        email: record.email,
        total_orders: record.total_orders,
        last_order_at: record.last_order_at,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<CustomerSummaryModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return CustomerSummaryModel.fromRecord(data as CustomerSummaryRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "CUSTOMER_SUMMARY_DATASOURCE_ERROR",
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
  rows: CustomerSummaryRecord[] | null,
): Result<CustomerSummaryModel[], AppError> => {
  const models: CustomerSummaryModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(CustomerSummaryModel.fromRecord(record));
    if (model.isError()) {
      return result.Error<CustomerSummaryModel[], AppError>(model.ErrorValue())
        .unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<CustomerSummaryModel[], AppError>(models).unwrap();
};
