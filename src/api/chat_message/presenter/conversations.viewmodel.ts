import type { AppError, Result } from "../../../core/index.ts";
import type { Conversation } from "../domain/entities/conversation.entity.ts";
import type { ConversationMessage } from "../domain/entities/conversation_message.entity.ts";
import type { ConversationService } from "../domain/services/conversation.service.ts";

export interface IConversationsViewModel {
  openOrGet(
    input: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>>;
  startNew(
    input: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>>;
  get(id: string): Promise<Result<Conversation, AppError>>;
  update(
    payload: {
      id: string;
      status?: "open" | "pending" | "closed";
      assignedAgentId?: string | null;
      title?: string | null;
      pinned?: boolean;
      archived?: boolean;
      active?: boolean;
    },
  ): Promise<Result<Conversation, AppError>>;
  sendMessage(
    input: {
      conversationId: string;
      senderId?: string | null;
      senderRole: "user" | "agent" | "system";
      content: string;
      contentType?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<Result<ConversationMessage, AppError>>;
  listMessages(
    input: { conversationId: string; limit?: number; after?: string },
  ): Promise<Result<ConversationMessage[], AppError>>;
  listForActor(
    input: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ): Promise<Result<Conversation[], AppError>>;
}

export class ConversationsViewModel implements IConversationsViewModel {
  constructor(private readonly service: ConversationService) {}
  openOrGet(
    input: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ) {
    return this.service.openOrGet(input);
  }
  startNew(
    input: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ) {
    return this.service.startNew(input);
  }
  get(id: string) {
    return this.service.getById(id);
  }
  update(
    payload: {
      id: string;
      status?: "open" | "pending" | "closed";
      assignedAgentId?: string | null;
      title?: string | null;
      pinned?: boolean;
      archived?: boolean;
      active?: boolean;
    },
  ) {
    return this.service.update(payload);
  }
  sendMessage(
    input: {
      conversationId: string;
      senderId?: string | null;
      senderRole: "user" | "agent" | "system";
      content: string;
      contentType?: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    return this.service.sendMessage(input);
  }
  listMessages(
    input: { conversationId: string; limit?: number; after?: string },
  ) {
    return this.service.listMessages(
      input.conversationId,
      input.limit ?? 50,
      input.after,
    );
  }

  listForActor(
    input: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ) {
    return this.service.listForActor({
      userId: input.userId ?? null,
      anonChatId: input.anonChatId ?? null,
      limit: input.limit ?? 20,
    });
  }
}
