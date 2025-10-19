import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import { CustomerModel, type CustomerRecord } from "../model/index.ts";

export interface ICustomerDatasource {
  findById(id: string): Promise<Result<CustomerModel, AppError>>;
  findByName(term: string): Promise<Result<CustomerModel[], AppError>>;
  list(): Promise<Result<CustomerModel[], AppError>>;
  insert(model: CustomerModel): Promise<Result<CustomerModel, AppError>>;
  update(model: CustomerModel): Promise<Result<CustomerModel, AppError>>;
}

const TABLE = "customers";

/**
 * Datasource Supabase para clientes.
 */
export class CustomerDatasource implements ICustomerDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<CustomerModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<CustomerModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    if (!data) {
      return result.Error<CustomerModel, AppError>(
        createAppError("CUSTOMER_NOT_FOUND", "Cliente nao encontrado"),
      ).unwrap();
    }

    return CustomerModel.fromRecord(data as CustomerRecord);
  }

  async findByName(term: string): Promise<Result<CustomerModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("name", pattern);

    if (error) {
      return result.Error<CustomerModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as CustomerRecord[]);
  }

  async list(): Promise<Result<CustomerModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("name", { ascending: true });

    if (error) {
      return result.Error<CustomerModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as CustomerRecord[]);
  }

  async insert(model: CustomerModel): Promise<Result<CustomerModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<CustomerModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return CustomerModel.fromRecord(data as CustomerRecord);
  }

  async update(model: CustomerModel): Promise<Result<CustomerModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        external_ref: record.external_ref,
        name: record.name,
        email: record.email,
        phone: record.phone,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<CustomerModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return CustomerModel.fromRecord(data as CustomerRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "CUSTOMER_DATASOURCE_ERROR",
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
  rows: CustomerRecord[] | null,
): Result<CustomerModel[], AppError> => {
  const models: CustomerModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(CustomerModel.fromRecord(record));
    if (model.isError()) {
      return result.Error<CustomerModel[], AppError>(model.ErrorValue())
        .unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<CustomerModel[], AppError>(models).unwrap();
};
