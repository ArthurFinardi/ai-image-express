import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import { ChatMessageModel, type ChatMessageRecord } from "../model/index.ts";

export interface IChatMessageDatasource {
  findById(id: string): Promise<Result<ChatMessageModel, AppError>>;
  findByName(term: string): Promise<Result<ChatMessageModel[], AppError>>;
  list(): Promise<Result<ChatMessageModel[], AppError>>;
  insert(model: ChatMessageModel): Promise<Result<ChatMessageModel, AppError>>;
  update(model: ChatMessageModel): Promise<Result<ChatMessageModel, AppError>>;
}

const TABLE = "chat_messages";

/**
 * Datasource Supabase para mensagens de chat.
 */
export class ChatMessageDatasource implements IChatMessageDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<ChatMessageModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<ChatMessageModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    if (!data) {
      return result.Error<ChatMessageModel, AppError>(
        createAppError("CHAT_MESSAGE_NOT_FOUND", "Mensagem nao encontrada"),
      ).unwrap();
    }

    return ChatMessageModel.fromRecord(data as ChatMessageRecord);
  }

  async findByName(
    term: string,
  ): Promise<Result<ChatMessageModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("content", pattern);

    if (error) {
      return result.Error<ChatMessageModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as ChatMessageRecord[]);
  }

  async list(): Promise<Result<ChatMessageModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: true });

    if (error) {
      return result.Error<ChatMessageModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return mapRecordsToModels(data as ChatMessageRecord[]);
  }

  async insert(
    model: ChatMessageModel,
  ): Promise<Result<ChatMessageModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<ChatMessageModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return ChatMessageModel.fromRecord(data as ChatMessageRecord);
  }

  async update(
    model: ChatMessageModel,
  ): Promise<Result<ChatMessageModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        customer_id: record.customer_id,
        order_id: record.order_id,
        role: record.role,
        content: record.content,
        audio_url: record.audio_url,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<ChatMessageModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }

    return ChatMessageModel.fromRecord(data as ChatMessageRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "CHAT_MESSAGE_DATASOURCE_ERROR",
    "Erro no datasource",
    {
      details: { message: error.message, details: error.details },
    },
  );
};

const escapeLikePattern = (term: string): string => {
  return term.trim().replaceAll("%", "\\%").replaceAll("_", "\\_");
};

const mapRecordsToModels = (
  rows: ChatMessageRecord[] | null,
): Result<ChatMessageModel[], AppError> => {
  const models: ChatMessageModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(ChatMessageModel.fromRecord(record));
    if (model.isError()) {
      return result.Error<ChatMessageModel[], AppError>(model.ErrorValue())
        .unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<ChatMessageModel[], AppError>(models).unwrap();
};
