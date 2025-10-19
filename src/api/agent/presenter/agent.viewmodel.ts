import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  Agent,
  AgentService,
  CreateAgentRequest,
  UpdateAgentRequest,
} from "../domain/index.ts";

export type {
  CreateAgentRequest,
  UpdateAgentRequest,
} from "../domain/entities/index.ts";

/**
 * ViewModel para agentes.
 * Exemplo de uso:
 * ```ts
 * const list = await viewModel.list();
 * ```
 */
export interface IAgentViewModel {
  list(): Promise<Result<Agent[], AppError>>;
  get(id: string): Promise<Result<Agent, AppError>>;
  findByName(term: string): Promise<Result<Agent[], AppError>>;
  create(payload: CreateAgentRequest): Promise<Result<Agent, AppError>>;
  update(payload: UpdateAgentRequest): Promise<Result<Agent, AppError>>;
  deactivate(id: string): Promise<Result<Agent, AppError>>;
}

export class AgentViewModel implements IAgentViewModel {
  constructor(private readonly service: AgentService) {}

  async list(): Promise<Result<Agent[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<Agent, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<Agent[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateAgentRequest,
  ): Promise<Result<Agent, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateAgentRequest,
  ): Promise<Result<Agent, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<Agent, AppError>> {
    return await this.service.deactivate(id);
  }
}
