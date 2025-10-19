import type { AppError, Result } from "../../../core/index.ts";
import type {
  CreateSystemLogRequest,
  SystemLog,
  SystemLogFilters,
  SystemLogService,
  UpdateSystemLogRequest,
} from "../domain/index.ts";

export type {
  CreateSystemLogRequest,
  SystemLogFilters,
  UpdateSystemLogRequest,
} from "../domain/index.ts";

export interface ISystemLogViewModel {
  list(): Promise<Result<SystemLog[], AppError>>;
  get(id: string): Promise<Result<SystemLog, AppError>>;
  findByName(term: string): Promise<Result<SystemLog[], AppError>>;
  findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLog[], AppError>>;
  create(
    payload: CreateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>>;
  update(
    payload: UpdateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>>;
  deactivate(id: string): Promise<Result<SystemLog, AppError>>;
}

export class SystemLogViewModel implements ISystemLogViewModel {
  constructor(private readonly service: SystemLogService) {}

  async list(): Promise<Result<SystemLog[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<SystemLog, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<SystemLog[], AppError>> {
    return await this.service.getByName(term);
  }

  async findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLog[], AppError>> {
    return await this.service.findByFilters(filters);
  }

  async create(
    payload: CreateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateSystemLogRequest,
  ): Promise<Result<SystemLog, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<SystemLog, AppError>> {
    return await this.service.deactivate(id);
  }
}
