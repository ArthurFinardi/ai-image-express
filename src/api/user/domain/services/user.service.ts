import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User,
} from "../entities/index.ts";
import type { IUserRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para usuarios.
 * Exemplo de uso:
 * ```ts
 * const created = result.from(await service.create(payload));
 * ```
 */
export interface UserService {
  getById(id: string): Promise<Result<User, AppError>>;
  getByEmail(email: string): Promise<Result<User, AppError>>;
  getByName(term: string): Promise<Result<User[], AppError>>;
  listAll(): Promise<Result<User[], AppError>>;
  create(payload: CreateUserRequest): Promise<Result<User, AppError>>;
  update(payload: UpdateUserRequest): Promise<Result<User, AppError>>;
  deactivate(id: string): Promise<Result<User, AppError>>;
}

/**
 * Implementacao padrao do servico.
 */
export class UserServiceImpl implements UserService {
  constructor(private readonly repository: IUserRepository) {}

  async getById(id: string): Promise<Result<User, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<User, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<User[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<User[], AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.findByName(term);
  }

  async getByEmail(email: string): Promise<Result<User, AppError>> {
    const e = email.trim().toLowerCase();
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regex.test(e)) {
      return result.Error<User, AppError>(
        createAppError("USER_INVALID_EMAIL", "Email invalido"),
      ).unwrap();
    }
    return await this.repository.findByEmail(e);
  }

  async listAll(): Promise<Result<User[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateUserRequest,
  ): Promise<Result<User, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateUserRequest,
  ): Promise<Result<User, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<User, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<User, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<User, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_NAME", "Nome obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
