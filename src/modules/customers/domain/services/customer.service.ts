import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateCustomerRequest,
  Customer,
  UpdateCustomerRequest,
} from "../entities/index.ts";
import type { ICustomerRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para clientes.
 * Exemplo de uso:
 * ```ts
 * const list = await service.listAll();
 * ```
 */
export interface CustomerService {
  getById(id: string): Promise<Result<Customer, AppError>>;
  getByName(term: string): Promise<Result<Customer[], AppError>>;
  listAll(): Promise<Result<Customer[], AppError>>;
  create(payload: CreateCustomerRequest): Promise<Result<Customer, AppError>>;
  update(payload: UpdateCustomerRequest): Promise<Result<Customer, AppError>>;
  deactivate(id: string): Promise<Result<Customer, AppError>>;
}

/**
 * Implementacao padrao do servico de clientes.
 */
export class CustomerServiceImpl implements CustomerService {
  constructor(private readonly repository: ICustomerRepository) {}

  async getById(id: string): Promise<Result<Customer, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<Customer, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<Customer[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<Customer[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<Customer[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateCustomerRequest,
  ): Promise<Result<Customer, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateCustomerRequest,
  ): Promise<Result<Customer, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<Customer, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<Customer, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<Customer, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_NAME", "Nome obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
