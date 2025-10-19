import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

export type SystemLogLevel = "info" | "error" | "warn" | "debug";

export interface SystemLogSnapshot {
  id: string;
  level: SystemLogLevel;
  source: string;
  message: string;
  meta: Record<string, unknown> | null;
  active: boolean;
  createdAt: string;
}

export interface CreateSystemLogRequest {
  level: SystemLogLevel;
  source: string;
  message: string;
  meta?: Record<string, unknown> | null;
  active?: boolean;
  createdAt?: string;
}

export interface UpdateSystemLogRequest {
  id: string;
  level?: SystemLogLevel;
  source?: string;
  message?: string;
  meta?: Record<string, unknown> | null;
  active?: boolean;
}

export interface SystemLogFilters {
  level?: SystemLogLevel;
  source?: string;
  message?: string;
  createdFrom?: string;
  createdTo?: string;
}

export class SystemLog {
  private constructor(private readonly snapshotRef: SystemLogSnapshot) {}

  get id(): string {
    return this.snapshotRef.id;
  }

  get level(): SystemLogLevel {
    return this.snapshotRef.level;
  }

  get source(): string {
    return this.snapshotRef.source;
  }

  get message(): string {
    return this.snapshotRef.message;
  }

  get meta(): Record<string, unknown> | null {
    return this.snapshotRef.meta ? { ...this.snapshotRef.meta } : null;
  }

  get active(): boolean {
    return this.snapshotRef.active;
  }

  get createdAt(): string {
    return this.snapshotRef.createdAt;
  }

  toSnapshot(): SystemLogSnapshot {
    return {
      ...this.snapshotRef,
      meta: this.snapshotRef.meta ? { ...this.snapshotRef.meta } : null,
    };
  }

  static create(
    request: CreateSystemLogRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<SystemLog, AppError> {
    const validation = validateCreateRequest(request);
    if (validation.isError()) {
      return result.Error<SystemLog, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const createdAt = request.createdAt
      ? request.createdAt
      : clock().toISOString();

    return result
      .Success<SystemLog, AppError>(
        new SystemLog({
          id: idProvider(),
          level: request.level,
          source: request.source.trim(),
          message: request.message.trim(),
          meta: request.meta ? { ...request.meta } : null,
          active: request.active ?? true,
          createdAt,
        }),
      )
      .unwrap();
  }

  static restore(snapshot: SystemLogSnapshot): Result<SystemLog, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<SystemLog, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return result.Success<SystemLog, AppError>(
      new SystemLog({
        ...snapshot,
        meta: snapshot.meta ? { ...snapshot.meta } : null,
      }),
    ).unwrap();
  }

  update(
    changes: UpdateSystemLogRequest,
  ): Result<SystemLog, AppError> {
    const validation = validateUpdate(this.snapshotRef, changes);
    if (validation.isError()) {
      return result.Error<SystemLog, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const updated: SystemLogSnapshot = {
      ...this.snapshotRef,
      level: changes.level ?? this.snapshotRef.level,
      source: changes.source?.trim() ?? this.snapshotRef.source,
      message: changes.message?.trim() ?? this.snapshotRef.message,
      meta: changes.meta !== undefined
        ? changes.meta
          ? { ...changes.meta }
          : null
        : this.snapshotRef.meta
          ? { ...this.snapshotRef.meta }
          : null,
      active: changes.active ?? this.snapshotRef.active,
    };

    return result.Success<SystemLog, AppError>(
      new SystemLog(updated),
    ).unwrap();
  }
}

const allowedLevels: ReadonlySet<SystemLogLevel> = new Set([
  "info",
  "error",
  "warn",
  "debug",
]);

const validateCreateRequest = (
  request: CreateSystemLogRequest,
): ResultHandler<void, AppError> => {
  if (!allowedLevels.has(request.level)) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_LEVEL", "Nivel invalido"),
    );
  }

  if (!request.source?.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_SOURCE", "Source obrigatoria"),
    );
  }

  if (!request.message?.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_MESSAGE", "Mensagem obrigatoria"),
    );
  }

  if (request.createdAt && !isIsoDate(request.createdAt)) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_CREATED_AT", "Data invalida"),
    );
  }

  if (
    request.active !== undefined && typeof request.active !== "boolean"
  ) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_ACTIVE", "Flag active invalida"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: SystemLogSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_ID", "Id obrigatorio"),
    );
  }
  return validateCreateRequest({
    level: snapshot.level,
    source: snapshot.source,
    message: snapshot.message,
    meta: snapshot.meta ?? undefined,
    active: snapshot.active,
    createdAt: snapshot.createdAt,
  });
};

const validateUpdate = (
  current: SystemLogSnapshot,
  changes: UpdateSystemLogRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== current.id) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.level !== undefined && !allowedLevels.has(changes.level)) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_LEVEL", "Nivel invalido"),
    );
  }

  if (changes.source !== undefined && !changes.source.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_SOURCE", "Source obrigatoria"),
    );
  }

  if (changes.message !== undefined && !changes.message.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_MESSAGE", "Mensagem obrigatoria"),
    );
  }

  if (
    changes.active !== undefined && typeof changes.active !== "boolean"
  ) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_ACTIVE", "Flag active invalida"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const isIsoDate = (value: string): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
};
