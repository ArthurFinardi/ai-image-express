import { type AppError, type Result, result } from "../../../../core/index.ts";
import {
  Conversation,
  type ConversationSnapshot,
} from "../../domain/entities/conversation.entity.ts";

export interface ConversationRecord {
  id: string;
  channel: string;
  status: string;
  created_by_user_id: string | null;
  assigned_agent_id: string | null;
  anon_chat_id: string | null;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export class ConversationModel {
  private constructor(private readonly rec: ConversationRecord) {}

  static fromEntity(ent: Conversation): Result<ConversationModel, AppError> {
    const s = ent.toSnapshot();
    return result.Success<ConversationModel, AppError>(
      new ConversationModel({
        id: s.id,
        channel: s.channel,
        status: s.status,
        created_by_user_id: s.createdByUserId,
        assigned_agent_id: s.assignedAgentId,
        anon_chat_id: s.anonChatId,
        last_message_at: s.lastMessageAt,
        created_at: s.createdAt,
        updated_at: s.updatedAt,
      }),
    ).unwrap();
  }

  static fromRecord(
    r: ConversationRecord,
  ): Result<ConversationModel, AppError> {
    const snap: ConversationSnapshot = {
      id: r.id,
      channel: r.channel,
      status: r.status as ConversationSnapshot["status"],
      createdByUserId: r.created_by_user_id,
      assignedAgentId: r.assigned_agent_id,
      anonChatId: r.anon_chat_id,
      lastMessageAt: r.last_message_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
    const ent = result.from(Conversation.restore(snap));
    if (ent.isError()) {
      return result.Error<ConversationModel, AppError>(ent.ErrorValue())
        .unwrap();
    }
    return result.Success<ConversationModel, AppError>(
      new ConversationModel({ ...r }),
    ).unwrap();
  }

  toEntity(): Result<Conversation, AppError> {
    const r = this.rec;
    return Conversation.restore({
      id: r.id,
      channel: r.channel,
      status: r.status as ConversationSnapshot["status"],
      createdByUserId: r.created_by_user_id,
      assignedAgentId: r.assigned_agent_id,
      anonChatId: r.anon_chat_id,
      lastMessageAt: r.last_message_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    });
  }

  toRecord(): ConversationRecord {
    return { ...this.rec };
  }
}
