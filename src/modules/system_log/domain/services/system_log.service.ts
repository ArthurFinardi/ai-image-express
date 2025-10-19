import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  CreateSystemLogRequest,
  SystemLog,
  SystemLogFilters,
  UpdateSystemLogRequest,
} from "../entities/index.ts";
import type { ISystemLogRepository } from "../repositories/index.ts";

export interface SystemLogService {
  getById(id: string): Promise<Result<SystemLog, AppError>>;
  getByName(term: string): Promise<Result<SystemLog[], AppError>>;
  findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLog[], AppError>>;
  listAll(): Promise<Result<SystemLog[], AppError>>;
  create(payload: CreateSystemLogRequest): Promise<Result<SystemLog, AppError>>;
  update(payload: UpdateSystemLogRequest): Promise<Result<SystemLog, AppError>>;
  deactivate(id: string): Promise<Result<SystemLog, AppError>>;
}

export class SystemLogServiceImpl implements SystemLogService {
  constructor(private readonly repository: ISystemLogRepository) {}

  async getById(id: string): Promise<Result<SystemLog, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<SystemLog, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<SystemLog[], AppError>> {
    const validation = validateSearchTerm(term);
    if (validation.isError()) {
      return result.Error<SystemLog[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLog[], AppError>> {
    const validation = validateFilters(filters);
    if (validation.isError()) {
      return result.Error<SystemLog[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByFilters(filters);
  }

  async listAll(): Promise<Result<SystemLog[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<SystemLog, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<SystemLog, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<SystemLog, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateSearchTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("SYSTEM_LOG_INVALID_TERM", "Termo obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateFilters = (
  filters: SystemLogFilters,
): ResultHandler<void, AppError> => {
  if (
    !filters.level && !filters.source?.trim() && !filters.message?.trim() &&
    !filters.createdFrom && !filters.createdTo
  ) {
    return result.Error<void, AppError>(
      createAppError(
        "SYSTEM_LOG_INVALID_FILTERS",
        "Informe ao menos um filtro",
      ),
    );
  }
  if (filters.createdFrom && !isIsoDate(filters.createdFrom)) {
    return result.Error<void, AppError>(
      createAppError(
        "SYSTEM_LOG_INVALID_FROM",
        "Data inicial invalida",
      ),
    );
  }
  if (filters.createdTo && !isIsoDate(filters.createdTo)) {
    return result.Error<void, AppError>(
      createAppError(
        "SYSTEM_LOG_INVALID_TO",
        "Data final invalida",
      ),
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
