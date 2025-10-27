import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import { UserModel, type UserRecord } from "../model/index.ts";

export interface IUserDatasource {
  findById(id: string): Promise<Result<UserModel, AppError>>;
  findByEmail(email: string): Promise<Result<UserModel, AppError>>;
  findByName(term: string): Promise<Result<UserModel[], AppError>>;
  list(): Promise<Result<UserModel[], AppError>>;
  insert(model: UserModel): Promise<Result<UserModel, AppError>>;
  update(model: UserModel): Promise<Result<UserModel, AppError>>;
}

const TABLE = "users";

/**
 * Datasource Supabase para usuarios.
 */
export class UserDatasource implements IUserDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<UserModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<UserModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    if (!data) {
      return result.Error<UserModel, AppError>(
        createAppError("USER_NOT_FOUND", "Usuario nao encontrado"),
      ).unwrap();
    }

    return UserModel.fromRecord(normalizeRecord(data as UserRecord));
  }

  async findByEmail(email: string): Promise<Result<UserModel, AppError>> {
    const normalized = email.trim().toLowerCase();
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .ilike("email", normalized)
      .maybeSingle();

    if (error) {
      if ((error as { code?: string }).code === "PGRST116") {
        return result.Error<UserModel, AppError>(
          createAppError("USER_NOT_FOUND", "Usuario nao encontrado", {
            status: 404,
          }),
        ).unwrap();
      }
      return result.Error<UserModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    if (!data) {
      return result.Error<UserModel, AppError>(
        createAppError("USER_NOT_FOUND", "Usuario nao encontrado", {
          status: 404,
        }),
      ).unwrap();
    }

    return UserModel.fromRecord(normalizeRecord(data as UserRecord));
  }

  async findByName(term: string): Promise<Result<UserModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("name", pattern);

    if (error) {
      return result.Error<UserModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as UserRecord[] | null);
  }

  async list(): Promise<Result<UserModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("name", { ascending: true });

    if (error) {
      return result.Error<UserModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as UserRecord[] | null);
  }

  async insert(model: UserModel): Promise<Result<UserModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<UserModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return UserModel.fromRecord(normalizeRecord(data as UserRecord));
  }

  async update(model: UserModel): Promise<Result<UserModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        name: record.name,
        email: record.email,
        roles: record.roles,
        active: record.active,
        last_login_at: record.last_login_at,
        cpf: record.cpf ?? null,
        birth_date: record.birth_date ?? null,
        nationality: record.nationality ?? null,
        birth_city: record.birth_city ?? null,
        address_cep: record.address_cep ?? null,
        address_street: record.address_street ?? null,
        address_number: record.address_number ?? null,
        address_complement: record.address_complement ?? null,
        address_district: record.address_district ?? null,
        address_city: record.address_city ?? null,
        address_state: record.address_state ?? null,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<UserModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return UserModel.fromRecord(normalizeRecord(data as UserRecord));
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "USER_DATASOURCE_ERROR",
    "Erro no datasource",
    {
      details: { message: error.message, details: error.details },
    },
  );
};

const escapeLikePattern = (term: string): string => {
  return term.trim().replaceAll("%", "\\%").replaceAll("_", "\\_");
};

const normalizeRecord = (record: UserRecord): UserRecord => ({
  ...record,
  roles: Array.isArray(record.roles) ? [...record.roles] : [],
});

const mapRecordsToModels = (
  rows: UserRecord[] | null,
): Result<UserModel[], AppError> => {
  const models: UserModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(UserModel.fromRecord(normalizeRecord(record)));
    if (model.isError()) {
      return result.Error<UserModel[], AppError>(model.ErrorValue()).unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<UserModel[], AppError>(models).unwrap();
};
