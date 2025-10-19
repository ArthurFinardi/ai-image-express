import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import {
  ProductSummaryModel,
  type ProductSummaryRecord,
} from "../model/index.ts";

export interface IProductSummaryDatasource {
  findById(id: string): Promise<Result<ProductSummaryModel, AppError>>;
  findByName(term: string): Promise<Result<ProductSummaryModel[], AppError>>;
  list(): Promise<Result<ProductSummaryModel[], AppError>>;
  insert(
    model: ProductSummaryModel,
  ): Promise<Result<ProductSummaryModel, AppError>>;
  update(
    model: ProductSummaryModel,
  ): Promise<Result<ProductSummaryModel, AppError>>;
}

const TABLE = "product_summary";

/**
 * Datasource Supabase para resumos de produto.
 */
export class ProductSummaryDatasource implements IProductSummaryDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<ProductSummaryModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<ProductSummaryModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    if (!data) {
      return result.Error<ProductSummaryModel, AppError>(
        createAppError("PRODUCT_SUMMARY_NOT_FOUND", "Resumo nao encontrado"),
      ).unwrap();
    }

    return ProductSummaryModel.fromRecord(data as ProductSummaryRecord);
  }

  async findByName(
    term: string,
  ): Promise<Result<ProductSummaryModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("title", pattern);

    if (error) {
      return result.Error<ProductSummaryModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as ProductSummaryRecord[] | null);
  }

  async list(): Promise<Result<ProductSummaryModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("title", { ascending: true });

    if (error) {
      return result.Error<ProductSummaryModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as ProductSummaryRecord[] | null);
  }

  async insert(
    model: ProductSummaryModel,
  ): Promise<Result<ProductSummaryModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<ProductSummaryModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return ProductSummaryModel.fromRecord(data as ProductSummaryRecord);
  }

  async update(
    model: ProductSummaryModel,
  ): Promise<Result<ProductSummaryModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        product_id: record.product_id,
        title: record.title,
        active: record.active,
        total_orders: record.total_orders,
        revenue_cents: record.revenue_cents,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<ProductSummaryModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return ProductSummaryModel.fromRecord(data as ProductSummaryRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "PRODUCT_SUMMARY_DATASOURCE_ERROR",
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
  rows: ProductSummaryRecord[] | null,
): Result<ProductSummaryModel[], AppError> => {
  const models: ProductSummaryModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(ProductSummaryModel.fromRecord(record));
    if (model.isError()) {
      return result.Error<ProductSummaryModel[], AppError>(model.ErrorValue())
        .unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<ProductSummaryModel[], AppError>(models).unwrap();
};
