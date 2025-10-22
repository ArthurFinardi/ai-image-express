import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  ConversationMessage,
  type ConversationMessageSnapshot,
} from "../../domain/entities/conversation_message.entity.ts";

export interface ConversationMessageRecord {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  sender_role: string;
  content: string;
  content_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export class ConversationMessageModel {
  private constructor(private readonly rec: ConversationMessageRecord) {}

  static fromEntity(
    ent: ConversationMessage,
  ): Result<ConversationMessageModel, AppError> {
    const s = ent.toSnapshot();
    return result.Success<ConversationMessageModel, AppError>(
      new ConversationMessageModel({
        id: s.id,
        conversation_id: s.conversationId,
        sender_id: s.senderId,
        sender_role: s.senderRole,
        content: s.content,
        content_type: s.contentType,
        metadata: s.metadata,
        created_at: s.createdAt,
      }),
    ).unwrap();
  }

  static fromRecord(
    r: ConversationMessageRecord,
  ): Result<ConversationMessageModel, AppError> {
    const snap: ConversationMessageSnapshot = {
      id: r.id,
      conversationId: r.conversation_id,
      senderId: r.sender_id,
      senderRole: r.sender_role as ConversationMessageSnapshot["senderRole"],
      content: r.content,
      contentType: r.content_type,
      metadata: r.metadata ?? {},
      createdAt: r.created_at,
    };
    const ent = result.from(ConversationMessage.restore(snap));
    if (ent.isError()) {
      return result.Error<ConversationMessageModel, AppError>(ent.ErrorValue())
        .unwrap();
    }
    return result.Success<ConversationMessageModel, AppError>(
      new ConversationMessageModel({ ...r }),
    ).unwrap();
  }

  toEntity(): Result<ConversationMessage, AppError> {
    const r = this.rec;
    return ConversationMessage.restore({
      id: r.id,
      conversationId: r.conversation_id,
      senderId: r.sender_id,
      senderRole: r.sender_role as ConversationMessageSnapshot["senderRole"],
      content: r.content,
      contentType: r.content_type,
      metadata: r.metadata ?? {},
      createdAt: r.created_at,
    });
  }

  toRecord(): ConversationMessageRecord {
    return { ...this.rec };
  }
}
