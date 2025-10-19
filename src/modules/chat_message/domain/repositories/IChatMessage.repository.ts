import type { Result } from "../../../../core/index.ts";
import type { AppError } from "../../../../core/index.ts";
import type {
  ChatMessage,
  CreateChatMessageRequest,
  UpdateChatMessageRequest,
} from "../entities/index.ts";

/**
 * Contrato do repositorio de mensagens de chat.
 * Exemplo de uso:
 * ```ts
 * const result = await repository.findById("chat-message-id");
 * ```
 */
export interface IChatMessageRepository {
  findById(id: string): Promise<Result<ChatMessage, AppError>>;
  findByName(term: string): Promise<Result<ChatMessage[], AppError>>;
  list(): Promise<Result<ChatMessage[], AppError>>;
  create(
    payload: CreateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>>;
  update(
    payload: UpdateChatMessageRequest,
  ): Promise<Result<ChatMessage, AppError>>;
  deactivate(id: string): Promise<Result<ChatMessage, AppError>>;
}
