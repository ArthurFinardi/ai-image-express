import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import {
  type SystemLog,
  SystemLog as SystemLogEntity,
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
    return result
      .Success<SystemLogModel, AppError>(
        new SystemLogModel({
          id: snapshot.id,
          level: snapshot.level,
          source: snapshot.source,
          message: snapshot.message,
          meta: snapshot.meta,
          active: snapshot.active,
          created_at: snapshot.createdAt,
        }),
      )
      .unwrap();
  }

  static fromRecord(record: SystemLogRecord): Result<SystemLogModel, AppError> {
    const restored = result.from(
      SystemLogEntity.restore({
        id: record.id,
        level: record.level as SystemLogEntity["level"],
        source: record.source,
        message: record.message,
        meta: isRecord(record.meta) ? { ...record.meta } : null,
        active: record.active,
        createdAt: record.created_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<SystemLogModel, AppError>(
        restored.ErrorValue(),
      ).unwrap();
    }

    return result
      .Success<SystemLogModel, AppError>(
        new SystemLogModel({
          id: record.id,
          level: record.level,
          source: record.source,
          message: record.message,
          meta: isRecord(record.meta) ? { ...record.meta } : null,
          active: record.active,
          created_at: record.created_at,
        }),
      )
      .unwrap();
  }

  toEntity(): Result<SystemLog, AppError> {
    return SystemLogEntity.restore({
      id: this.record.id,
      level: this.record.level as SystemLogEntity["level"],
      source: this.record.source,
      message: this.record.message,
      meta: isRecord(this.record.meta) ? { ...this.record.meta } : null,
      active: this.record.active,
      createdAt: this.record.created_at,
    });
  }

  toRecord(): SystemLogRecord {
    return { ...this.record, meta: this.record.meta ?? null };
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return value !== null && typeof value === "object" && !Array.isArray(value);
};
