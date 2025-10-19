import type {
  CreateSystemLogRequest,
  SystemLog,
  SystemLogFilters,
  SystemLogSnapshot,
  UpdateSystemLogRequest,
} from "../entities/index.ts";
import type { AppError, Result } from "../../../../core/index.ts";

export interface ISystemLogRepository {
  findById(id: string): Promise<Result<SystemLog, AppError>>;
  findByName(term: string): Promise<Result<SystemLog[], AppError>>;
  findByFilters(
    filters: SystemLogFilters,
  ): Promise<Result<SystemLog[], AppError>>;
  list(): Promise<Result<SystemLog[], AppError>>;
  create(payload: CreateSystemLogRequest): Promise<Result<SystemLog, AppError>>;
  update(payload: UpdateSystemLogRequest): Promise<Result<SystemLog, AppError>>;
  deactivate(id: string): Promise<Result<SystemLog, AppError>>;
  restore(snapshot: SystemLogSnapshot): Promise<Result<SystemLog, AppError>>;
}
