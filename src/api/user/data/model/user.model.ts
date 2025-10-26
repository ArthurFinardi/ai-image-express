import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { User } from "../../domain/entities/index.ts";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  roles: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
  // Campos cadastrais opcionais
  cpf?: string | null;
  birth_date?: string | null;
  nationality?: string | null;
  birth_city?: string | null;
}

/**
 * Modelo de persistencia para usuarios.
 */
export class UserModel {
  private constructor(private readonly record: UserRecord) {}

  /**
   * Converte entidade em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = UserModel.fromEntity(user);
   * ```
   */
  static fromEntity(user: User): Result<UserModel, AppError> {
    const snapshot = user.toSnapshot();
    return result.Success<UserModel, AppError>(
      new UserModel({
        id: snapshot.id,
        name: snapshot.name,
        email: snapshot.email,
        roles: [...snapshot.roles],
        active: snapshot.active,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
        last_login_at: snapshot.lastLoginAt,
        cpf: snapshot.cpf ?? null,
        birth_date: snapshot.birthDate ?? null,
        nationality: snapshot.nationality ?? null,
        birth_city: snapshot.birthCity ?? null,
      }),
    ).unwrap();
  }

  /**
   * Converte registro em modelo validado.
   * Exemplo de uso:
   * ```ts
   * const model = UserModel.fromRecord(record);
   * ```
   */
  static fromRecord(record: UserRecord): Result<UserModel, AppError> {
    const restored = result.from(
      User.restore({
        id: record.id,
        name: record.name,
        email: record.email,
        roles: record.roles,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
        lastLoginAt: record.last_login_at,
        cpf: (record as UserRecord).cpf ?? null,
        birthDate: (record as UserRecord).birth_date ?? null,
        nationality: (record as UserRecord).nationality ?? null,
        birthCity: (record as UserRecord).birth_city ?? null,
      }),
    );

    if (restored.isError()) {
      return result.Error<UserModel, AppError>(restored.ErrorValue()).unwrap();
    }

    return result.Success<UserModel, AppError>(
      new UserModel({ ...record, roles: [...record.roles] }),
    ).unwrap();
  }

  /**
   * Converte JSON em modelo.
   */
  static fromJson(json: string): Result<UserModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<UserRecord>(json));
    if (parsed.isError()) {
      return result.Error<UserModel, AppError>(
        createAppError(
          "USER_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }

    return UserModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade.
   */
  toEntity(): Result<User, AppError> {
    return User.restore({
      id: this.record.id,
      name: this.record.name,
      email: this.record.email,
      roles: [...this.record.roles],
      active: this.record.active,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
      lastLoginAt: this.record.last_login_at,
      cpf: this.record.cpf ?? null,
      birthDate: this.record.birth_date ?? null,
      nationality: this.record.nationality ?? null,
      birthCity: this.record.birth_city ?? null,
    });
  }

  /**
   * Serializa modelo em JSON.
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "USER_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para persistencia.
   */
  toRecord(): UserRecord {
    return {
      ...this.record,
      roles: [...this.record.roles],
    };
  }
}
