import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

export type ConversationStatus = "open" | "pending" | "closed";

export interface ConversationSnapshot {
  id: string;
  channel: string;
  status: ConversationStatus;
  createdByUserId: string | null;
  assignedAgentId: string | null;
  anonChatId: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  title?: string | null;
  pinned?: boolean;
  archived?: boolean;
  active?: boolean;
}

export interface CreateConversationRequest {
  channel?: string;
  userId?: string | null;
  anonChatId?: string | null;
  title?: string | null;
}

export interface UpdateConversationRequest {
  id: string;
  status?: ConversationStatus;
  assignedAgentId?: string | null;
  title?: string | null;
  pinned?: boolean;
  archived?: boolean;
  active?: boolean;
}

export class Conversation {
  private constructor(private readonly snap: ConversationSnapshot) {}

  toSnapshot(): ConversationSnapshot {
    return { ...this.snap };
  }

  static create(
    req: CreateConversationRequest,
    now: () => Date = () => new Date(),
    idGen: () => string = () => crypto.randomUUID(),
  ): Result<Conversation, AppError> {
    const v = validateCreate(req);
    if (v.isError()) return result.Error(v.ErrorValue()).unwrap();
    const ts = now().toISOString();
    const s: ConversationSnapshot = {
      id: idGen(),
      channel: (req.channel ?? "web").trim() || "web",
      status: "open",
      createdByUserId: req.userId ?? null,
      assignedAgentId: null,
      anonChatId: (req.anonChatId ?? null),
      lastMessageAt: null,
      createdAt: ts,
      updatedAt: ts,
      title: (req.title ?? null),
      pinned: false,
      archived: false,
      active: true,
    };
    return result.Success(new Conversation(s)).unwrap();
  }

  static restore(s: ConversationSnapshot): Result<Conversation, AppError> {
    const v = validateSnapshot(s);
    if (v.isError()) return result.Error(v.ErrorValue()).unwrap();
    return result.Success(new Conversation({ ...s })).unwrap();
  }

  update(
    changes: UpdateConversationRequest,
    now: () => Date = () => new Date(),
  ): Result<Conversation, AppError> {
    if (!changes.id || changes.id !== this.snap.id) {
      return result.Error(createAppError("CHAT_CONV_INVALID_ID", "Id invalido"))
        .unwrap();
    }
    const next: ConversationSnapshot = {
      ...this.snap,
      status: changes.status ?? this.snap.status,
      assignedAgentId: (changes.assignedAgentId === undefined)
        ? this.snap.assignedAgentId
        : (changes.assignedAgentId ?? null),
      title: (changes.title === undefined)
        ? this.snap.title ?? null
        : (changes.title ?? null),
      pinned: (changes.pinned === undefined)
        ? (this.snap.pinned ?? false)
        : Boolean(changes.pinned),
      archived: (changes.archived === undefined)
        ? (this.snap.archived ?? false)
        : Boolean(changes.archived),
      active: (changes.active === undefined)
        ? (this.snap.active ?? true)
        : Boolean(changes.active),
      updatedAt: now().toISOString(),
    };
    return result.Success(new Conversation(next)).unwrap();
  }
}

const validateCreate = (
  req: CreateConversationRequest,
): ResultHandler<void, AppError> => {
  if (
    !((req.userId && req.userId.trim()) ||
      (req.anonChatId && req.anonChatId.trim()))
  ) {
    return result.Error(
      createAppError(
        "CHAT_CONV_ACTOR_REQUIRED",
        "userId ou anonChatId obrigatorio",
      ),
    );
  }
  return result.Success(undefined);
};

const validateSnapshot = (
  s: ConversationSnapshot,
): ResultHandler<void, AppError> => {
  if (!s.id?.trim()) {
    return result.Error(
      createAppError("CHAT_CONV_INVALID_ID", "Id obrigatorio"),
    );
  }
  if (!s.channel?.trim()) {
    return result.Error(
      createAppError("CHAT_CONV_INVALID_CHANNEL", "Canal obrigatorio"),
    );
  }
  if (!["open", "pending", "closed"].includes(s.status)) {
    return result.Error(
      createAppError("CHAT_CONV_INVALID_STATUS", "Status invalido"),
    );
  }
  if (!isIso(s.createdAt) || !isIso(s.updatedAt)) {
    return result.Error(
      createAppError("CHAT_CONV_INVALID_DATES", "Datas invalidas"),
    );
  }
  // sanity defaults
  if (s.pinned === undefined) s.pinned = false;
  if (s.archived === undefined) s.archived = false;
  if (s.active === undefined) s.active = true;
  return result.Success(undefined);
};

const isIso = (v: string) => !!v && Number.isFinite(Date.parse(v));
