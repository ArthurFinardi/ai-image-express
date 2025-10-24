import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import {
  ConversationModel,
  type ConversationRecord,
} from "../model/conversation.model.ts";
import {
  ConversationMessageModel,
  type ConversationMessageRecord,
} from "../model/conversation_message.model.ts";

const T_CONV = "chat_conversations";
const T_MSG = "chat_conversation_messages";

export interface IConversationDatasource {
  getById(id: string): Promise<Result<ConversationModel, AppError>>;
  findOpenByUserOrAnon(
    params: { userId?: string | null; anonChatId?: string | null },
  ): Promise<Result<ConversationModel | null, AppError>>;
  listByUserOrAnon(
    params: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ): Promise<Result<ConversationModel[], AppError>>;
  insert(
    model: ConversationModel,
  ): Promise<Result<ConversationModel, AppError>>;
  update(
    model: ConversationModel,
  ): Promise<Result<ConversationModel, AppError>>;

  listMessages(
    conversationId: string,
    limit: number,
    after?: string,
  ): Promise<Result<ConversationMessageModel[], AppError>>;
  insertMessage(
    model: ConversationMessageModel,
  ): Promise<Result<ConversationMessageModel, AppError>>;
}

export class ConversationDatasource implements IConversationDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}
  private get client() {
    return this.provider.getClient();
  }

  async getById(id: string): Promise<Result<ConversationModel, AppError>> {
    const { data, error } = await this.client.from(T_CONV).select("*").eq(
      "id",
      id,
    ).maybeSingle();
    if (error) return result.Error(mapPgError(error)).unwrap();
    if (!data) {
      return result.Error(
        createAppError("CHAT_CONV_NOT_FOUND", "Conversacao nao encontrada"),
      ).unwrap();
    }
    return ConversationModel.fromRecord(data as ConversationRecord);
  }

  async findOpenByUserOrAnon(
    { userId, anonChatId }: {
      userId?: string | null;
      anonChatId?: string | null;
    },
  ): Promise<Result<ConversationModel | null, AppError>> {
    let q = this.client.from(T_CONV).select("*").eq("status", "open").eq(
      "active",
      true,
    ).eq("archived", false).order(
      "updated_at",
      { ascending: false },
    ).limit(1);
    if (userId) q = q.eq("created_by_user_id", userId);
    else if (anonChatId) q = q.eq("anon_chat_id", anonChatId);
    const { data, error } = await q.maybeSingle();
    if (error && error.code !== "PGRST116") {
      return result.Error(mapPgError(error)).unwrap();
    }
    if (!data) {
      return result.Success<ConversationModel | null, AppError>(null).unwrap();
    }
    const model = result.from(
      ConversationModel.fromRecord(data as ConversationRecord),
    );
    if (model.isError()) return result.Error(model.ErrorValue()).unwrap();
    return result.Success(model.SuccessValue()).unwrap();
  }

  async listByUserOrAnon(
    { userId, anonChatId, limit }: {
      userId?: string | null;
      anonChatId?: string | null;
      limit?: number;
    },
  ): Promise<Result<ConversationModel[], AppError>> {
    let q = this.client.from(T_CONV).select("*").eq("active", true).eq(
      "archived",
      false,
    ).order("pinned", { ascending: false }).order(
      "last_message_at",
      { ascending: false, nullsFirst: true },
    ).order("created_at", { ascending: false });
    if (userId) q = q.eq("created_by_user_id", userId);
    else if (anonChatId) q = q.eq("anon_chat_id", anonChatId);
    if (limit) q = q.limit(limit);
    const { data, error } = await q;
    if (error) {
      console.log("[conv.ds] listByUserOrAnon error", error);
      return result.Error(mapPgError(error)).unwrap();
    }
    const rows = (data as ConversationRecord[]) ?? [];
    const models = rows.map((r) => result.from(ConversationModel.fromRecord(r)))
      .filter((r) => r.isSuccess()).map((r) => r.SuccessValue());
    return result.Success(models).unwrap();
  }

  async insert(
    model: ConversationModel,
  ): Promise<Result<ConversationModel, AppError>> {
    const rec = model.toRecord();
    const { data, error } = await this.client.from(T_CONV).insert([rec]).select(
      "*",
    ).single();
    if (error) return result.Error(mapPgError(error)).unwrap();
    return ConversationModel.fromRecord(data as ConversationRecord);
  }

  async update(
    model: ConversationModel,
  ): Promise<Result<ConversationModel, AppError>> {
    const rec = model.toRecord();
    const { data, error } = await this.client.from(T_CONV)
      .update({
        status: rec.status,
        assigned_agent_id: rec.assigned_agent_id,
        last_message_at: rec.last_message_at,
        updated_at: rec.updated_at,
        title: rec.title ?? null,
        pinned: rec.pinned ?? false,
        archived: rec.archived ?? false,
        active: rec.active ?? true,
      })
      .eq("id", rec.id)
      .select("*")
      .single();
    if (error) return result.Error(mapPgError(error)).unwrap();
    return ConversationModel.fromRecord(data as ConversationRecord);
  }

  async listMessages(
    conversationId: string,
    limit: number,
    after?: string,
  ): Promise<Result<ConversationMessageModel[], AppError>> {
    let q = this.client.from(T_MSG).select("*").eq(
      "conversation_id",
      conversationId,
    ).order("created_at", { ascending: true }).limit(limit);
    if (after) q = q.gt("created_at", after);
    const { data, error } = await q;
    if (error) return result.Error(mapPgError(error)).unwrap();
    const arr = (data as ConversationMessageRecord[]) ?? [];
    const models = arr.map((r) =>
      result.from(ConversationMessageModel.fromRecord(r))
    ).filter((r) => r.isSuccess()).map((r) => r.SuccessValue());
    return result.Success(models).unwrap();
  }

  async insertMessage(
    model: ConversationMessageModel,
  ): Promise<Result<ConversationMessageModel, AppError>> {
    const rec = model.toRecord();
    const { data, error } = await this.client.from(T_MSG).insert([rec]).select(
      "*",
    ).single();
    if (error) return result.Error(mapPgError(error)).unwrap();
    return ConversationMessageModel.fromRecord(
      data as ConversationMessageRecord,
    );
  }
}

const mapPgError = (e: { code?: string; message?: string }): AppError =>
  createAppError("CHAT_DB_ERROR", e.message ?? "Erro de banco");
