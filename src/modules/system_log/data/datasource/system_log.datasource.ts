import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import {
  SystemLogModel,
  type SystemLogRecord,
} from "../model/index.ts";
import type { SystemLogFilters, SystemLogLevel } from "../../domain/index.ts";

export interface ISystemLogDatasource {
  findById(id: string): Promise<Result<SystemLogModel, AppError>>;
  findByName(term: string): Promise<Result<SystemLogModel[], AppError>>;
  findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLogModel[], AppError>>;
  list(): Promise<Result<SystemLogModel[], AppError>>;
  insert(model: SystemLogModel): Promise<Result<SystemLogModel, AppError>>;
  update(model: SystemLogModel): Promise<Result<SystemLogModel, AppError>>;
}

const TABLE = "system_logs";

export class SystemLogDatasource implements ISystemLogDatasource {
  constructor(private readonly clientProvider: SupabaseClientProvider) {}

  private get client() {
    return this.clientProvider.getClient();
  }

  async findById(id: string): Promise<Result<SystemLogModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<SystemLogModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    if (!data) {
      return result.Error<SystemLogModel, AppError>(
        createAppError("SYSTEM_LOG_NOT_FOUND", "Log nao encontrado"),
      ).unwrap();
    }

    return SystemLogModel.fromSnapshot(mapRecordToSnapshot(data as SystemLogRecord));
  }

  async findByName(
    term: string,
  ): Promise<Result<SystemLogModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .ilike("message", pattern)
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) {
      return result.Error<SystemLogModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as SystemLogRecord[]);
  }

  async findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLogModel[], AppError>> {
    let query = this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (filters.level) {
      query = query.eq("level", filters.level);
    }
    if (filters.source?.trim()) {
      query = query.ilike("source", `%${escapeLikePattern(filters.source)}%`);
    }
    if (filters.message?.trim()) {
      query = query.ilike("message", `%${escapeLikePattern(filters.message)}%`);
    }
    if (filters.createdFrom) {
      query = query.gte("created_at", filters.createdFrom);
    }
    if (filters.createdTo) {
      query = query.lte("created_at", filters.createdTo);
    }

    const { data, error } = await query;

    if (error) {
      return result.Error<SystemLogModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as SystemLogRecord[]);
  }

  async list(): Promise<Result<SystemLogModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) {
      return result.Error<SystemLogModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as SystemLogRecord[]);
  }

  async insert(
    model: SystemLogModel,
  ): Promise<Result<SystemLogModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<SystemLogModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return SystemLogModel.fromSnapshot(mapRecordToSnapshot(data as SystemLogRecord));
  }

  async update(
    model: SystemLogModel,
  ): Promise<Result<SystemLogModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        level: record.level,
        source: record.source,
        message: record.message,
        meta: record.meta,
        active: record.active,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<SystemLogModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return SystemLogModel.fromSnapshot(mapRecordToSnapshot(data as SystemLogRecord));
  }
}

const mapRecordsToModels = (
  records: SystemLogRecord[],
): Result<SystemLogModel[], AppError> => {
  const models: SystemLogModel[] = [];
  for (const record of records ?? []) {
    const snapshot = mapRecordToSnapshot(record);
    const modelOutcome = result.from(SystemLogModel.fromSnapshot(snapshot));
    if (modelOutcome.isError()) {
      return result.Error<SystemLogModel[], AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }
    models.push(modelOutcome.SuccessValue());
  }
  return result.Success<SystemLogModel[], AppError>(models).unwrap();
};

const mapRecordToSnapshot = (record: SystemLogRecord) => ({
  id: record.id,
  level: record.level as SystemLogLevel,
  source: record.source,
  message: record.message,
  meta: isRecord(record.meta) ? { ...record.meta } : null,
  active: record.active,
  createdAt: record.created_at,
});

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError("SYSTEM_LOG_DATASOURCE_ERROR", "Erro no datasource", {
    details: { message: error.message, details: error.details },
  });
};

const escapeLikePattern = (term: string): string => {
  return term.trim().replaceAll("%", "\\%").replaceAll("_", "\\_");
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return value !== null && typeof value === "object" && !Array.isArray(value);
};
