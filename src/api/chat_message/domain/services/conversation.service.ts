import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  Conversation,
  type UpdateConversationRequest,
} from "../entities/conversation.entity.ts";
import {
  ConversationMessage,
  type CreateConversationMessageRequest,
} from "../entities/conversation_message.entity.ts";
import type { IConversationRepository } from "../repositories/IConversation.repository.ts";

export interface ConversationService {
  openOrGet(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>>;
  startNew(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>>;
  getById(id: string): Promise<Result<Conversation, AppError>>;
  update(
    payload: UpdateConversationRequest,
  ): Promise<Result<Conversation, AppError>>;
  listForActor(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ): Promise<Result<Conversation[], AppError>>;
  sendMessage(
    req: CreateConversationMessageRequest,
  ): Promise<Result<ConversationMessage, AppError>>;
  listMessages(
    conversationId: string,
    limit: number,
    after?: string,
  ): Promise<Result<ConversationMessage[], AppError>>;
}

export class ConversationServiceImpl implements ConversationService {
  constructor(private readonly repo: IConversationRepository) {}

  openOrGet(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ) {
    return this.repo.getOrCreateOpen(params);
  }

  startNew(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ) {
    return this.repo.createNew(params);
  }

  getById(id: string) {
    return this.repo.getById(id);
  }

  async update(payload: UpdateConversationRequest) {
    const current = result.from(await this.repo.getById(payload.id));
    if (current.isError()) return result.Error(current.ErrorValue()).unwrap();
    const updated = result.from(current.SuccessValue().update(payload));
    if (updated.isError()) return result.Error(updated.ErrorValue()).unwrap();
    return this.repo.update(updated.SuccessValue());
  }

  async sendMessage(req: CreateConversationMessageRequest) {
    const conv = result.from(await this.repo.getById(req.conversationId));
    if (conv.isError()) return result.Error(conv.ErrorValue()).unwrap();
    const msg = result.from(ConversationMessage.create(req));
    if (msg.isError()) return result.Error(msg.ErrorValue()).unwrap();
    const persisted = result.from(
      await this.repo.createMessage(msg.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error(persisted.ErrorValue()).unwrap();
    }
    // bump last_message_at
    const bump = result.from(
      conv.SuccessValue().update({ id: conv.SuccessValue().toSnapshot().id }),
    );
    if (bump.isSuccess()) {
      const snap = bump.SuccessValue().toSnapshot();
      const updated = Conversation.restore({
        ...snap,
        lastMessageAt: persisted.SuccessValue().toSnapshot().createdAt,
        updatedAt: new Date().toISOString(),
      });
      const upd = result.from(updated);
      if (upd.isSuccess()) await this.repo.update(upd.SuccessValue());
    }
    return persisted.unwrap();
  }

  listMessages(conversationId: string, limit: number, after?: string) {
    return this.repo.listMessages(conversationId, limit, after);
  }

  listForActor(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ) {
    return this.repo.listForActor(params);
  }
}
