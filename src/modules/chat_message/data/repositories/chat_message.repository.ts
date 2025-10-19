import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  ChatMessage,
  type CreateChatMessageRequest,
  type UpdateChatMessageRequest,
} from "../../domain/entities/index.ts";
import type { IChatMessageRepository } from "../../domain/repositories/index.ts";
import type { IChatMessageDatasource } from "../datasource/index.ts";
import { ChatMessageModel } from "../model/index.ts";

/**
 * Repositorio que converte modelos em entidades de dominio.
 */
export class ChatMessageRepository implements IChatMessageRepository {
  constructor(private readonly datasource: IChatMessageDatasource) {}

  async findById(id: string): Promise<Result<ChatMessage, AppError>> {
    const modelOutcome = result.from(await this.datasource.findById(id));
    if (modelOutcome.isError()) {
      return result.Error<ChatMessage, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const entity = result.from(modelOutcome.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<ChatMessage, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async findByName(
    term: string,
  ): Promise<Result<ChatMessage[], AppError>> {
    const modelsOutcome = result.from(await this.datasource.findByName(term));
    if (modelsOutcome.isError()) {
      return result.Error<ChatMessage[], AppError>(modelsOutcome.ErrorValue())
        .unwrap();
    }

    const entities: ChatMessage[] = [];
    for (const model of modelsOutcome.SuccessValue()) {
      const entity = result.from(model.toEntity());
      if (entity.isError()) {
        return result.Error<ChatMessage[], AppError>(entity.ErrorValue())
          .unwrap();
      }
      entities.push(entity.SuccessValue());
    }

    return result.Success<ChatMessage[], AppError>(entities).unwrap();
  }

  async list(): Promise<Result<ChatMessage[], AppError>> {
    const modelsOutcome = result.from(await this.datasource.list());
    if (modelsOutcome.isError()) {
      return result.Error<ChatMessage[], AppError>(modelsOutcome.ErrorValue())
        .unwrap();
    }

    const entities: ChatMessage[] = [];
    for (const model of modelsOutcome.SuccessValue()) {
      const entity = result.from(model.toEntity());
      if (entity.isError()) {
        return result.Error<ChatMessage[], AppError>(entity.ErrorValue())
          .unwrap();
      }
      entities.push(entity.SuccessValue());
    }

    return result.Success<ChatMessage[], AppError>(entities).unwrap();
  }

  async create(
    payload: CreateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>> {
    const entityOutcome = result.from(ChatMessage.create(payload));
    if (entityOutcome.isError()) {
      return entityOutcome.unwrap();
    }

    const modelOutcome = result.from(
      ChatMessageModel.fromEntity(entityOutcome.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<ChatMessage, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.insert(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<ChatMessage, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<ChatMessage, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async update(
    payload: UpdateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>> {
    const currentModel = result.from(
      await this.datasource.findById(payload.id),
    );
    if (currentModel.isError()) {
      return result.Error<ChatMessage, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<ChatMessage, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update(payload),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      ChatMessageModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<ChatMessage, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<ChatMessage, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<ChatMessage, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }

  async deactivate(id: string): Promise<Result<ChatMessage, AppError>> {
    const currentModel = result.from(await this.datasource.findById(id));
    if (currentModel.isError()) {
      return result.Error<ChatMessage, AppError>(currentModel.ErrorValue())
        .unwrap();
    }

    const currentEntity = result.from(currentModel.SuccessValue().toEntity());
    if (currentEntity.isError()) {
      return result.Error<ChatMessage, AppError>(currentEntity.ErrorValue())
        .unwrap();
    }

    const updatedEntity = result.from(
      currentEntity.SuccessValue().update({ id, active: false }),
    );
    if (updatedEntity.isError()) {
      return updatedEntity.unwrap();
    }

    const modelOutcome = result.from(
      ChatMessageModel.fromEntity(updatedEntity.SuccessValue()),
    );
    if (modelOutcome.isError()) {
      return result.Error<ChatMessage, AppError>(modelOutcome.ErrorValue())
        .unwrap();
    }

    const persisted = result.from(
      await this.datasource.update(modelOutcome.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error<ChatMessage, AppError>(persisted.ErrorValue())
        .unwrap();
    }

    const entity = result.from(persisted.SuccessValue().toEntity());
    if (entity.isError()) {
      return result.Error<ChatMessage, AppError>(entity.ErrorValue()).unwrap();
    }

    return entity.unwrap();
  }
}
