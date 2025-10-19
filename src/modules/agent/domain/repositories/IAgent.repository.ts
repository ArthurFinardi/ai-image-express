import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  Agent,
  CreateAgentRequest,
  UpdateAgentRequest,
} from "../entities/index.ts";

/**
 * Repositorio de agentes.
 * Exemplo de uso:
 * ```ts
 * const agent = await repository.findById("agent-id");
 * ```
 */
export interface IAgentRepository {
  findById(id: string): Promise<Result<Agent, AppError>>;
  findByName(term: string): Promise<Result<Agent[], AppError>>;
  list(): Promise<Result<Agent[], AppError>>;
  create(payload: CreateAgentRequest): Promise<Result<Agent, AppError>>;
  update(payload: UpdateAgentRequest): Promise<Result<Agent, AppError>>;
  deactivate(id: string): Promise<Result<Agent, AppError>>;
}
