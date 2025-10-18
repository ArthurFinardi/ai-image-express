import type { Result } from "../../../core/index.ts";
import type { Product, ProductService } from "../domain/index.ts";
import type {
  CreateProductRequest,
  UpdateProductRequest,
} from "../domain/entities/index.ts";

export type {
  CreateProductRequest,
  UpdateProductRequest,
} from "../domain/entities/index.ts";
import type { AppError } from "../../../core/index.ts";

export interface IProductViewModel {
  list(): Promise<Result<Product[], AppError>>;
  get(id: string): Promise<Result<Product, AppError>>;
  findByName(name: string): Promise<Result<Product[], AppError>>;
  create(payload: CreateProductRequest): Promise<Result<Product, AppError>>;
  update(payload: UpdateProductRequest): Promise<Result<Product, AppError>>;
  deactivate(id: string): Promise<Result<Product, AppError>>;
}

export class ProductViewModel implements IProductViewModel {
  constructor(private readonly service: ProductService) {}

  async list(): Promise<Result<Product[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<Product, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(name: string): Promise<Result<Product[], AppError>> {
    return await this.service.getByName(name);
  }

  async create(
    payload: CreateProductRequest,
  ): Promise<Result<Product, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateProductRequest,
  ): Promise<Result<Product, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<Product, AppError>> {
    return await this.service.deactivate(id);
  }
}
