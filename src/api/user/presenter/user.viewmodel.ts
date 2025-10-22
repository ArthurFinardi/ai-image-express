import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User,
  UserService,
} from "../domain/index.ts";

export type {
  CreateUserRequest,
  UpdateUserRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel para usuarios.
 * Exemplo de uso:
 * ```ts
 * const list = await viewModel.list();
 * ```
 */
export interface IUserViewModel {
  list(): Promise<Result<User[], AppError>>;
  get(id: string): Promise<Result<User, AppError>>;
  getByEmail(email: string): Promise<Result<User, AppError>>;
  findByName(term: string): Promise<Result<User[], AppError>>;
  create(payload: CreateUserRequest): Promise<Result<User, AppError>>;
  update(payload: UpdateUserRequest): Promise<Result<User, AppError>>;
  deactivate(id: string): Promise<Result<User, AppError>>;
}

export class UserViewModel implements IUserViewModel {
  constructor(private readonly service: UserService) {}

  async list(): Promise<Result<User[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<User, AppError>> {
    return await this.service.getById(id);
  }

  async getByEmail(email: string): Promise<Result<User, AppError>> {
    return await this.service.getByEmail(email);
  }

  async findByName(term: string): Promise<Result<User[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateUserRequest,
  ): Promise<Result<User, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateUserRequest,
  ): Promise<Result<User, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<User, AppError>> {
    return await this.service.deactivate(id);
  }
}
