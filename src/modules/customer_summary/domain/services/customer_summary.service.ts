import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateCustomerSummaryRequest,
  CustomerSummary,
  UpdateCustomerSummaryRequest,
} from "../entities/index.ts";
import type { ICustomerSummaryRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para resumos de clientes.
 * Exemplo de uso:
 * ```ts
 * const list = await service.listAll();
 * ```
 */
export interface CustomerSummaryService {
  getById(id: string): Promise<Result<CustomerSummary, AppError>>;
  getByName(term: string): Promise<Result<CustomerSummary[], AppError>>;
  listAll(): Promise<Result<CustomerSummary[], AppError>>;
  create(
    payload: CreateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>>;
  update(
    payload: UpdateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>>;
  deactivate(id: string): Promise<Result<CustomerSummary, AppError>>;
}

/**
 * Implementacao padrao do servico CustomerSummary.
 */
export class CustomerSummaryServiceImpl implements CustomerSummaryService {
  constructor(private readonly repository: ICustomerSummaryRepository) {}

  async getById(id: string): Promise<Result<CustomerSummary, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<CustomerSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<CustomerSummary[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<CustomerSummary[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<CustomerSummary[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateCustomerSummaryRequest,
  ): Promise<Result<CustomerSummary, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<CustomerSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<CustomerSummary, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<CustomerSummary, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_SUMMARY_INVALID_NAME", "Nome obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
