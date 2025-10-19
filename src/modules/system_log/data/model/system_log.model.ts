import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type {
  CreateSystemLogRequest,
  SystemLog,
  SystemLogSnapshot,
} from "../../domain/index.ts";

export interface SystemLogRecord {
  id: string;
  level: string;
  source: string;
  message: string;
  meta: unknown | null;
  active: boolean;
  created_at: string;
}

export class SystemLogModel {
  private constructor(private readonly record: SystemLogRecord) {}

  static fromEntity(entity: SystemLog): Result<SystemLogModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<SystemLogModel, AppError>(
      new SystemLogModel({
        id: snapshot.id,
        level: snapshot.level,
        source: snapshot.source,
        message: snapshot.message,
        meta: snapshot.meta,
        active: snapshot.active,
        created_at: snapshot.createdAt,
      }),
    ).unwrap();
  }

  static fromSnapshot(
    snapshot: SystemLogSnapshot,
  ): Result<SystemLogModel, AppError> {
    return result.Success<SystemLogModel, AppError>(
      new SystemLogModel({
        id: snapshot.id,
        level: snapshot.level,
        source: snapshot.source,
        message: snapshot.message,
        meta: snapshot.meta,
        active: snapshot.active,
        created_at: snapshot.createdAt,
      }),
    ).unwrap();
  }

  static restore(
    record: SystemLogRecord,
  ): Result<SystemLog, AppError> {
    const restored = SystemLog.restore({
      id: record.id,
      level: record.level as ReturnType<SystemLog["level"]>,
      source: record.source,
      message: record.message,
      meta: isRecord(record.meta) ? { ...record.meta } : null,
      active: record.active,
      createdAt: record.created_at,
    });
    if (restored.isError()) {
      return result.Error<SystemLog, AppError>(restored.ErrorValue()).unwrap();
    }
    return restored;
  }

  toRecord(): SystemLogRecord {
    return { ...this.record, meta: this.record.meta ?? null };
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return value !== null && typeof value === "object" && !Array.isArray(value);
};
