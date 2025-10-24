import { type AppError, type Result, result } from "../../../../core/index.ts";
import type { IConversationRepository } from "../../domain/repositories/IConversation.repository.ts";
import {
  Conversation,
  type CreateConversationRequest,
} from "../../domain/entities/conversation.entity.ts";
import { ConversationMessage } from "../../domain/entities/conversation_message.entity.ts";
import { ConversationDatasource } from "../datasource/conversation.datasource.ts";
import { ConversationModel } from "../model/conversation.model.ts";
import { ConversationMessageModel } from "../model/conversation_message.model.ts";

export class ConversationRepository implements IConversationRepository {
  constructor(private readonly ds: ConversationDatasource) {}

  async getById(id: string): Promise<Result<Conversation, AppError>> {
    const m = result.from(await this.ds.getById(id));
    if (m.isError()) return result.Error(m.ErrorValue()).unwrap();
    return m.SuccessValue().toEntity();
  }

  async getOrCreateOpen(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>> {
    const found = result.from(
      await this.ds.findOpenByUserOrAnon({
        userId: params.userId ?? null,
        anonChatId: params.anonChatId ?? null,
      }),
    );
    if (found.isError()) return result.Error(found.ErrorValue()).unwrap();
    if (found.SuccessValue()) {
      return found.SuccessValue()!.toEntity();
    }
    const createdReq: CreateConversationRequest = {
      userId: params.userId ?? null,
      anonChatId: params.anonChatId ?? null,
      channel: params.channel ?? "web",
    };
    const ent = result.from(Conversation.create(createdReq));
    if (ent.isError()) return result.Error(ent.ErrorValue()).unwrap();
    const model = result.from(ConversationModel.fromEntity(ent.SuccessValue()));
    if (model.isError()) return result.Error(model.ErrorValue()).unwrap();
    const persisted = result.from(await this.ds.insert(model.SuccessValue()));
    if (persisted.isError()) {
      return result.Error(persisted.ErrorValue()).unwrap();
    }
    return persisted.SuccessValue().toEntity();
  }

  async createNew(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      channel?: string;
    },
  ): Promise<Result<Conversation, AppError>> {
    const ent = result.from(Conversation.create({
      userId: params.userId ?? null,
      anonChatId: params.anonChatId ?? null,
      channel: params.channel ?? "web",
    }));
    if (ent.isError()) return result.Error(ent.ErrorValue()).unwrap();
    const model = result.from(ConversationModel.fromEntity(ent.SuccessValue()));
    if (model.isError()) return result.Error(model.ErrorValue()).unwrap();
    const persisted = result.from(await this.ds.insert(model.SuccessValue()));
    if (persisted.isError()) {
      return result.Error(persisted.ErrorValue()).unwrap();
    }
    return persisted.SuccessValue().toEntity();
  }

  async update(conv: Conversation): Promise<Result<Conversation, AppError>> {
    const model = result.from(ConversationModel.fromEntity(conv));
    if (model.isError()) return result.Error(model.ErrorValue()).unwrap();
    const persisted = result.from(await this.ds.update(model.SuccessValue()));
    if (persisted.isError()) {
      return result.Error(persisted.ErrorValue()).unwrap();
    }
    return persisted.SuccessValue().toEntity();
  }

  async listForActor(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ) {
    const models = result.from(
      await this.ds.listByUserOrAnon({
        userId: params.userId ?? null,
        anonChatId: params.anonChatId ?? null,
        limit: params.limit ?? 20,
      }),
    );
    if (models.isError()) return result.Error(models.ErrorValue()).unwrap();
    const entities = models.SuccessValue().map((m) => result.from(m.toEntity()))
      .filter((r) => r.isSuccess()).map((r) => r.SuccessValue());
    return result.Success(entities).unwrap();
  }
  async listMessages(conversationId: string, limit: number, after?: string) {
    const models = result.from(
      await this.ds.listMessages(conversationId, limit, after),
    );
    if (models.isError()) return result.Error(models.ErrorValue()).unwrap();
    const entities = models.SuccessValue().map((m) => result.from(m.toEntity()))
      .filter((r) => r.isSuccess()).map((r) => r.SuccessValue());
    return result.Success(entities).unwrap();
  }

  async createMessage(msg: ConversationMessage) {
    const model = result.from(ConversationMessageModel.fromEntity(msg));
    if (model.isError()) return result.Error(model.ErrorValue()).unwrap();
    const persisted = result.from(
      await this.ds.insertMessage(model.SuccessValue()),
    );
    if (persisted.isError()) {
      return result.Error(persisted.ErrorValue()).unwrap();
    }
    return persisted.SuccessValue().toEntity();
  }
}
