import type { Result } from "../../../core/index.ts";
import type { AppError } from "../../../core/index.ts";
import type {
  ChatMessage,
  ChatMessageService,
  CreateChatMessageRequest,
  UpdateChatMessageRequest,
} from "../domain/index.ts";

export type {
  CreateChatMessageRequest,
  UpdateChatMessageRequest,
} from "../domain/entities/index.ts";

/**
 * Contrato da viewmodel de mensagens de chat.
 * Exemplo de uso:
 * ```ts
 * const list = await viewModel.list();
 * ```
 */
export interface IChatMessageViewModel {
  list(): Promise<Result<ChatMessage[], AppError>>;
  get(id: string): Promise<Result<ChatMessage, AppError>>;
  findByName(term: string): Promise<Result<ChatMessage[], AppError>>;
  create(
    payload: CreateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>>;
  update(
    payload: UpdateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>>;
  deactivate(id: string): Promise<Result<ChatMessage, AppError>>;
}

export class ChatMessageViewModel implements IChatMessageViewModel {
  constructor(private readonly service: ChatMessageService) {}

  async list(): Promise<Result<ChatMessage[], AppError>> {
    return await this.service.listAll();
  }

  async get(id: string): Promise<Result<ChatMessage, AppError>> {
    return await this.service.getById(id);
  }

  async findByName(term: string): Promise<Result<ChatMessage[], AppError>> {
    return await this.service.getByName(term);
  }

  async create(
    payload: CreateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>> {
    return await this.service.create(payload);
  }

  async update(
    payload: UpdateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>> {
    return await this.service.update(payload);
  }

  async deactivate(id: string): Promise<Result<ChatMessage, AppError>> {
    return await this.service.deactivate(id);
  }
}
