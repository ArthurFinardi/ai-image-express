import { type AppError, type Result } from "../../../../core/index.ts";

import { ProductModel } from "../model/index.ts";

export interface IProductDatasource {
  findById(id: string): Promise<Result<ProductModel, AppError>>;
  findByName(name: string): Promise<Result<ProductModel[], AppError>>;
  list(): Promise<Result<ProductModel[], AppError>>;
  insert(model: ProductModel): Promise<Result<ProductModel, AppError>>;
  update(model: ProductModel): Promise<Result<ProductModel, AppError>>;
}
