import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";
import type {
  ChatMessage,
  CreateChatMessageRequest,
  UpdateChatMessageRequest,
} from "../entities/index.ts";
import type { IChatMessageRepository } from "../repositories/index.ts";

/**
 * Servico de dominio para mensagens de chat.
 * Exemplo de uso:
 * ```ts
 * const created = result.from(await service.create(payload));
 * ```
 */
export interface ChatMessageService {
  getById(id: string): Promise<Result<ChatMessage, AppError>>;
  getByName(term: string): Promise<Result<ChatMessage[], AppError>>;
  listAll(): Promise<Result<ChatMessage[], AppError>>;
  create(
    payload: CreateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>>;
  update(
    payload: UpdateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>>;
  deactivate(id: string): Promise<Result<ChatMessage, AppError>>;
}

/**
 * Implementacao padrao do servico de dominio.
 */
export class ChatMessageServiceImpl implements ChatMessageService {
  constructor(private readonly repository: IChatMessageRepository) {}

  async getById(id: string): Promise<Result<ChatMessage, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<ChatMessage, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findById(id);
  }

  async getByName(term: string): Promise<Result<ChatMessage[], AppError>> {
    const validation = validateTerm(term);
    if (validation.isError()) {
      return result.Error<ChatMessage[], AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.findByName(term);
  }

  async listAll(): Promise<Result<ChatMessage[], AppError>> {
    return await this.repository.list();
  }

  async create(
    payload: CreateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>> {
    return await this.repository.create(payload);
  }

  async update(
    payload: UpdateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>> {
    const validation = validateId(payload.id);
    if (validation.isError()) {
      return result.Error<ChatMessage, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.update(payload);
  }

  async deactivate(id: string): Promise<Result<ChatMessage, AppError>> {
    const validation = validateId(id);
    if (validation.isError()) {
      return result.Error<ChatMessage, AppError>(validation.ErrorValue())
        .unwrap();
    }
    return await this.repository.deactivate(id);
  }
}

const validateId = (id: string): ResultHandler<void, AppError> => {
  if (!id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_ID", "Id obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};

const validateTerm = (term: string): ResultHandler<void, AppError> => {
  if (!term?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_TERM", "Termo obrigatorio"),
    );
  }
  return result.Success<void, AppError>(undefined);
};
