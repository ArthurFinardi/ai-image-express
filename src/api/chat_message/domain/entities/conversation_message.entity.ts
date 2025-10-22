import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

export type ConversationMessageRole = "user" | "agent" | "system";

export interface ConversationMessageSnapshot {
  id: string;
  conversationId: string;
  senderId: string | null;
  senderRole: ConversationMessageRole;
  content: string;
  contentType: string; // text/markdown/json
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface CreateConversationMessageRequest {
  conversationId: string;
  senderId?: string | null;
  senderRole: ConversationMessageRole;
  content: string;
  contentType?: string;
  metadata?: Record<string, unknown>;
}

export class ConversationMessage {
  private constructor(private readonly snap: ConversationMessageSnapshot) {}
  toSnapshot(): ConversationMessageSnapshot {
    return { ...this.snap };
  }

  static create(
    req: CreateConversationMessageRequest,
    now: () => Date = () => new Date(),
    idGen: () => string = () => crypto.randomUUID(),
  ): Result<ConversationMessage, AppError> {
    const v = validateCreate(req);
    if (v.isError()) return result.Error(v.ErrorValue()).unwrap();
    const ts = now().toISOString();
    const s: ConversationMessageSnapshot = {
      id: idGen(),
      conversationId: req.conversationId,
      senderId: req.senderId ?? null,
      senderRole: req.senderRole,
      content: req.content.trim(),
      contentType: (req.contentType ?? "text"),
      metadata: req.metadata ?? {},
      createdAt: ts,
    };
    return result.Success(new ConversationMessage(s)).unwrap();
  }

  static restore(
    s: ConversationMessageSnapshot,
  ): Result<ConversationMessage, AppError> {
    const v = validateSnapshot(s);
    if (v.isError()) return result.Error(v.ErrorValue()).unwrap();
    return result.Success(new ConversationMessage({ ...s })).unwrap();
  }
}

const validateCreate = (
  req: CreateConversationMessageRequest,
): ResultHandler<void, AppError> => {
  if (!req.conversationId?.trim()) {
    return result.Error(
      createAppError("CHAT_MSG_INVALID_CONV", "Conversacao obrigatoria"),
    );
  }
  if (!["user", "agent", "system"].includes(req.senderRole)) {
    return result.Error(
      createAppError("CHAT_MSG_INVALID_ROLE", "Role invalida"),
    );
  }
  if (!req.content?.trim()) {
    return result.Error(
      createAppError("CHAT_MSG_INVALID_CONTENT", "Conteudo obrigatorio"),
    );
  }
  return result.Success(undefined);
};

const validateSnapshot = (
  s: ConversationMessageSnapshot,
): ResultHandler<void, AppError> => {
  if (!s.id?.trim()) {
    return result.Error(
      createAppError("CHAT_MSG_INVALID_ID", "Id obrigatorio"),
    );
  }
  return validateCreate({
    conversationId: s.conversationId,
    senderId: s.senderId,
    senderRole: s.senderRole,
    content: s.content,
    contentType: s.contentType,
    metadata: s.metadata,
  });
};
