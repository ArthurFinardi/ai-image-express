import type { AppError, Result } from "../../../../core/index.ts";
import type { Conversation } from "../entities/conversation.entity.ts";
import type { ConversationMessage } from "../entities/conversation_message.entity.ts";

export interface IConversationRepository {
  getById(id: string): Promise<Result<Conversation, AppError>>;
  getOrCreateOpen(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>>;
  createNew(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>>;
  update(conv: Conversation): Promise<Result<Conversation, AppError>>;

  listForActor(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ): Promise<Result<Conversation[], AppError>>;
  listMessages(
    conversationId: string,
    limit: number,
    after?: string,
  ): Promise<Result<ConversationMessage[], AppError>>;
  createMessage(
    msg: ConversationMessage,
  ): Promise<Result<ConversationMessage, AppError>>;
}
