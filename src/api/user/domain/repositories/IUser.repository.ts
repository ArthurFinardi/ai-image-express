import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User,
} from "../entities/index.ts";

/**
 * Repositorio de usuarios.
 * Exemplo de uso:
 * ```ts
 * const user = await repository.findById("user-id");
 * ```
 */
export interface IUserRepository {
  findById(id: string): Promise<Result<User, AppError>>;
  findByEmail(email: string): Promise<Result<User, AppError>>;
  findByName(term: string): Promise<Result<User[], AppError>>;
  list(): Promise<Result<User[], AppError>>;
  create(payload: CreateUserRequest): Promise<Result<User, AppError>>;
  update(payload: UpdateUserRequest): Promise<Result<User, AppError>>;
  deactivate(id: string): Promise<Result<User, AppError>>;
}
