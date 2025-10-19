import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  CreateCustomerRequest,
  Customer,
  CustomerService,
  UpdateCustomerRequest,
} from "../domain/index.ts";

export type {
  CreateCustomerRequest,
  UpdateCustomerRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel para clientes.
 * Exemplo de uso:
 * ```ts
 * const outcome = await viewModel.list();
 * ```
 */
export interface ICustomerViewModel {
  list(): Promise<Result<Customer[], AppError>>;
  get(id: string): Promise<Result<Customer, AppError>>;
  findByName(term: string): Promise<Result<Customer[], AppError>>;
  create(payload: CreateCustomerRequest): Promise<Result<Customer, AppError>>;
  update(payload: UpdateCustomerRequest): Promise<Result<Customer, AppError>>;
  deactivate(id: string): Promise<Result<Customer, AppError>>;
}

export class CustomerViewModel implements ICustomerViewModel {
  constructor(private readonly service: CustomerService) {}

  async list(): Promise<Result<Customer[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<Customer, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<Customer[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateCustomerRequest,
  ): Promise<Result<Customer, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateCustomerRequest,
  ): Promise<Result<Customer, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<Customer, AppError>> {
    return await this.service.deactivate(id);
  }
}
