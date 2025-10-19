import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  Agent,
  type CreateAgentRequest,
  type UpdateAgentRequest,
} from "../../domain/entities/index.ts";
import type { IAgentRepository } from "../../domain/repositories/index.ts";
import type { IAgentDatasource } from "../datasource/index.ts";
import { AgentModel } from "../model/index.ts";

/**
 * Repositorio que converte dados persistidos em entidades Agent.
 */
export class AgentRepository implements IAgentRepository {
  constructor(private readonly datasource: IAgentDatasource) {}

  async findById(id: string): Promise<Result<Agent, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<Agent, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const entityOutcome = result.from(modelOutcome.SuccessValue().toEntity());
    if (entityOutcome.isError()) {
      return result.Error<Agent, AppError>(entityOutcome.ErrorValue()).unwrap();
    }

    return entityOutcome.unwrap();
  }

  async findByName(term: string): Promise<Result<Agent[], AppError>> {
    const listOutcome = result.from(await this.datasource.findByName(term));
    if (listOutcome.isError()) {
      return result.Error<Agent[], AppError>(listOutcome.ErrorValue()).unwrap();
    }

    const agents: Agent[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<Agent[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      agents.push(entityOutcome.SuccessValue());
    }

    return result.Success<Agent[], AppError>(agents).unwrap();
  }

  async list(): Promise<Result<Agent[], AppError>> {
    const listOutcome = result.from(await this.datasource.list());
    if (listOutcome.isError()) {
      return result.Error<Agent[], AppError>(listOutcome.ErrorValue()).unwrap();
    }

    const agents: Agent[] = [];
    for (const model of listOutcome.SuccessValue()) {
      const entityOutcome = result.from(model.toEntity());
      if (entityOutcome.isError()) {
        return result.Error<Agent[], AppError>(entityOutcome.ErrorValue())
          .unwrap();
      }
      agents.push(entityOutcome.SuccessValue());
    }

    return result.Success<Agent[], AppError>(agents).unwrap();
  }

  async create(
    payload: CreateAgentRequest,
  ): Promise<Result<Agent, AppError>> {
    const entityOutcome = result.from(Agent.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      AgentModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Agent, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Agent, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Agent, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateAgentRequest,
  ): Promise<Result<Agent, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<Agent, AppError>(currentModel.ErrorValue()).unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<Agent, AppError>(currentEntity.ErrorValue()).unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      AgentModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Agent, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Agent, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Agent, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<Agent, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<Agent, AppError>(currentModel.ErrorValue()).unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<Agent, AppError>(currentEntity.ErrorValue()).unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      AgentModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<Agent, AppError>(modelOutcome.ErrorValue()).unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<Agent, AppError>(persisted.ErrorValue()).unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<Agent, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
