import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { ChatMessage } from "../../domain/entities/index.ts";
import type { ChatMessageSnapshot } from "../../domain/entities/index.ts";

export interface ChatMessageRecord {
  id: string;
  customer_id: string;
  order_id: string;
  role: string;
  content: string;
  audio_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
  email: string | null;
  chat_id: string | null;
}

/**
 * Modelo de persistencia para mensagens de chat.
 */
export class ChatMessageModel {
  private constructor(private readonly record: ChatMessageRecord) {}

  /**
   * Cria modelo a partir da entidade.
   * Exemplo de uso:
   * ```ts
   * const model = ChatMessageModel.fromEntity(entity);
   * ```
   */
  static fromEntity(entity: ChatMessage): Result<ChatMessageModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<ChatMessageModel, AppError>(
      new ChatMessageModel({
        id: snapshot.id,
        customer_id: snapshot.customerId,
        order_id: snapshot.orderId,
        role: snapshot.role,
        content: snapshot.content,
        audio_url: snapshot.audioUrl,
        active: snapshot.active,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
        email: snapshot.email,
        chat_id: snapshot.chatId,
      }),
    ).unwrap();
  }

  /**
   * Converte registro em modelo validado.
   * Exemplo de uso:
   * ```ts
   * const model = ChatMessageModel.fromRecord(record);
   * ```
   */
  static fromRecord(
    record: ChatMessageRecord,
  ): Result<ChatMessageModel, AppError> {
    const restored = result.from(
      ChatMessage.restore({
        id: record.id,
        customerId: record.customer_id,
        orderId: record.order_id,
        role: record.role as ChatMessageSnapshot["role"],
        content: record.content,
        audioUrl: record.audio_url,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
        email: record.email,
        chatId: record.chat_id,
      }),
    );
    if (restored.isError()) {
      return result.Error<ChatMessageModel, AppError>(
        restored.ErrorValue(),
      ).unwrap();
    }
    return result
      .Success<ChatMessageModel, AppError>(new ChatMessageModel({ ...record }))
      .unwrap();
  }

  /**
   * Converte JSON em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = ChatMessageModel.fromJson(json);
   * ```
   */
  static fromJson(json: string): Result<ChatMessageModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<ChatMessageRecord>(json));
    if (parsed.isError()) {
      return result.Error<ChatMessageModel, AppError>(
        createAppError(
          "CHAT_MESSAGE_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }
    return ChatMessageModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade.
   * Exemplo de uso:
   * ```ts
   * const entity = result.from(model.toEntity());
   * ```
   */
  toEntity(): Result<ChatMessage, AppError> {
    return ChatMessage.restore({
      id: this.record.id,
      customerId: this.record.customer_id,
      orderId: this.record.order_id,
      role: this.record.role as ChatMessageSnapshot["role"],
      content: this.record.content,
      audioUrl: this.record.audio_url,
      active: this.record.active,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
      email: this.record.email,
      chatId: this.record.chat_id,
    });
  }

  /**
   * Serializa modelo em JSON.
   * Exemplo de uso:
   * ```ts
   * const json = result.from(model.toJson());
   * ```
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "CHAT_MESSAGE_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para uso no datasource.
   */
  toRecord(): ChatMessageRecord {
    return { ...this.record };
  }
}
