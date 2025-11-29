import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import { ProductModel, type ProductRecord } from "../model/index.ts";
import { IProductDatasource } from "./index.ts";

//export interface IProductDatasource {
//  findById(id: string): Promise<Result<ProductModel, AppError>>;
//  findByName(name: string): Promise<Result<ProductModel[], AppError>>;
//  list(): Promise<Result<ProductModel[], AppError>>;
//  insert(model: ProductModel): Promise<Result<ProductModel, AppError>>;
//  update(model: ProductModel): Promise<Result<ProductModel, AppError>>;
//}

const TABLE = "products";

/**
 * DataSource baseado em Supabase para produtos.
 */
export class ProductDatasource implements IProductDatasource {
  constructor(private readonly clientProvider: SupabaseClientProvider) {}

  private get client() {
    return this.clientProvider.getClient();
  }

  async findById(id: string): Promise<Result<ProductModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<ProductModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    if (!data) {
      return result.Error<ProductModel, AppError>(
        createAppError("PRODUCT_NOT_FOUND", "Produto nao encontrado"),
      ).unwrap();
    }

    return ProductModel.fromRecord(data as ProductRecord);
  }

  async findByName(name: string): Promise<Result<ProductModel[], AppError>> {
    const pattern = `%${escapeLikePattern(name)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .ilike("title", pattern);

    if (error) {
      return result.Error<ProductModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    const rows = (data ?? []) as ProductRecord[];
    const models: ProductModel[] = [];
    for (const record of rows) {
      const mapped = result.from(ProductModel.fromRecord(record));
      if (mapped.isError()) {
        return result.Error<ProductModel[], AppError>(mapped.ErrorValue())
          .unwrap();
      }
      models.push(mapped.SuccessValue());
    }

    return result.Success<ProductModel[], AppError>(models).unwrap();
  }

  async list(): Promise<Result<ProductModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*");

    if (error) {
      return result.Error<ProductModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    const rows = (data ?? []) as ProductRecord[];
    const models: ProductModel[] = [];
    for (const record of rows) {
      const mapped = result.from(ProductModel.fromRecord(record));
      if (mapped.isError()) {
        return result.Error<ProductModel[], AppError>(mapped.ErrorValue())
          .unwrap();
      }
      models.push(mapped.SuccessValue());
    }

    return result.Success<ProductModel[], AppError>(models).unwrap();
  }

  async insert(model: ProductModel): Promise<Result<ProductModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<ProductModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return ProductModel.fromRecord(data as ProductRecord);
  }

  async update(model: ProductModel): Promise<Result<ProductModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        title: record.title,
        description: record.description,
        price_cents: record.price_cents,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<ProductModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return ProductModel.fromRecord(data as ProductRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError("PRODUCT_DATASOURCE_ERROR", "Erro no datasource", {
    details: { message: error.message, details: error.details },
  });
};

const escapeLikePattern = (term: string): string => {
  return term.trim().replaceAll("%", "\\%").replaceAll("_", "\\_");
};
