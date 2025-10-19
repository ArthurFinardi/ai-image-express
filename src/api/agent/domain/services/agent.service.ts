import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  Agent,
  CreateAgentRequest,
  UpdateAgentRequest,
} from "../entities/index.ts";
import type { IAgentRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para agentes.
 * Exemplo de uso:
 * ```ts
 * const service = new AgentServiceImpl(repository);
 * const created = result.from(await service.create(payload));
 * ```
 */
export interface AgentService {
  getById(id: string): Promise<Result<Agent, AppError>>;
  getByName(term: string): Promise<Result<Agent[], AppError>>;
  listAll(): Promise<Result<Agent[], AppError>>;
  create(payload: CreateAgentRequest): Promise<Result<Agent, AppError>>;
  update(payload: UpdateAgentRequest): Promise<Result<Agent, AppError>>;
  deactivate(id: string): Promise<Result<Agent, AppError>>;
}

/**
 * Implementacao padrao do servico de agentes.
 */
export class AgentServiceImpl implements AgentService {
  constructor(private readonly repository: IAgentRepository) {}

  async getById(id: string): Promise<Result<Agent, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<Agent, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<Agent[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<Agent[], AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<Agent[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateAgentRequest,
  ): Promise<Result<Agent, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateAgentRequest,
  ): Promise<Result<Agent, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<Agent, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<Agent, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<Agent, AppError>(validation.ErrorValue()).unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_NAME", "Nome obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
