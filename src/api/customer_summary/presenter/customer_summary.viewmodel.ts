import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  CreateCustomerSummaryRequest,
  CustomerSummary,
  CustomerSummaryService,
  UpdateCustomerSummaryRequest,
} from "../domain/index.ts";

export type {
  CreateCustomerSummaryRequest,
  UpdateCustomerSummaryRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel para resumos de clientes.
 * Exemplo de uso:
 * ```ts
 * const summaries = await viewModel.list();
 * ```
 */
export interface ICustomerSummaryViewModel {
  list(): Promise<Result<CustomerSummary[], AppError>>;
  get(id: string): Promise<Result<CustomerSummary, AppError>>;
  findByName(term: string): Promise<Result<CustomerSummary[], AppError>>;
  create(
    payload: CreateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>>;
  update(
    payload: UpdateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>>;
  deactivate(id: string): Promise<Result<CustomerSummary, AppError>>;
}

export class CustomerSummaryViewModel implements ICustomerSummaryViewModel {
  constructor(private readonly service: CustomerSummaryService) {}

  async list(): Promise<Result<CustomerSummary[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<CustomerSummary, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<CustomerSummary[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<CustomerSummary, AppError>> {
    return await this.service.deactivate(id);
  }
}
