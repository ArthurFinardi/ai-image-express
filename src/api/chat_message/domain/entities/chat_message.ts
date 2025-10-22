import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Snapshot persistido de uma mensagem de chat.
 * Exemplo de uso:
 * ```ts
 * const snapshot: ChatMessageSnapshot = {
 *   id: crypto.randomUUID(),
 *   customerId: "customer-id",
 *   orderId: "order-id",
 *   role: "agent",
 *   content: "Mensagem enviada ao cliente.",
 *   audioUrl: null,
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface ChatMessageSnapshot {
  id: string;
  customerId: string;
  orderId: string;
  role: ChatMessageRole;
  content: string;
  audioUrl: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  email: string | null;
  chatId: string | null;
}

export type ChatMessageRole = "agent" | "customer" | "system";

/**
 * Payload para criar mensagem de chat.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateChatMessageRequest = {
 *   customerId: "customer-id",
 *   orderId: "order-id",
 *   role: "agent",
 *   content: "Mensagem enviada",
 *   audioUrl: null,
 * };
 * ```
 */
export interface CreateChatMessageRequest {
  customerId: string;
  orderId: string;
  role: ChatMessageRole;
  content: string;
  audioUrl?: string | null;
  email: string | null;
  chatId: string | null;
}

/**
 * Payload para atualizar mensagem existente.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateChatMessageRequest = {
 *   id: "chat-message-id",
 *   content: "Mensagem ajustada",
 * };
 * ```
 */
export interface UpdateChatMessageRequest {
  id: string;
  content?: string;
  audioUrl?: string | null;
  active?: boolean;
}

/**
 * Entidade de dominio que representa mensagens de chat.
 */
export class ChatMessage {
  private constructor(private readonly snapshot: ChatMessageSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get customerId(): string {
    return this.snapshot.customerId;
  }

  get orderId(): string {
    return this.snapshot.orderId;
  }

  get role(): ChatMessageRole {
    return this.snapshot.role;
  }

  get content(): string {
    return this.snapshot.content;
  }

  get audioUrl(): string | null {
    return this.snapshot.audioUrl;
  }

  get active(): boolean {
    return this.snapshot.active;
  }

  get createdAt(): string {
    return this.snapshot.createdAt;
  }

  get updatedAt(): string {
    return this.snapshot.updatedAt;
  }

  get email(): string | null {
    return this.snapshot.email;
  }

  get chatId(): string | null {
    return this.snapshot.chatId;
  }

  /**
   * Retorna snapshot serializavel da entidade.
   * Exemplo de uso:
   * ```ts
   * const snapshot = chatMessage.toSnapshot();
   * ```
   */
  toSnapshot(): ChatMessageSnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria nova mensagem de chat a partir do payload do dominio.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(ChatMessage.create(payload));
   * ```
   */
  static create(
    payload: CreateChatMessageRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<ChatMessage, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<ChatMessage, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const now = clock().toISOString();
    const audioUrl = payload.audioUrl === undefined
      ? null
      : sanitizeAudioUrl(payload.audioUrl);

    return result.Success<ChatMessage, AppError>(
      new ChatMessage({
        id: idProvider(),
        customerId: payload.customerId.trim(),
        orderId: payload.orderId.trim(),
        role: payload.role,
        content: payload.content.trim(),
        audioUrl,
        active: true,
        createdAt: now,
        updatedAt: now,
        email: payload.email,
        chatId: payload.chatId,
      }),
    ).unwrap();
  }

  /**
   * Restaura entidade a partir de snapshot persistido.
   * Exemplo de uso:
   * ```ts
   * const restored = result.from(ChatMessage.restore(snapshot));
   * ```
   */
  static restore(
    snapshot: ChatMessageSnapshot,
  ): Result<ChatMessage, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<ChatMessage, AppError>(validation.ErrorValue())
        .unwrap();
    }

    return result.Success<ChatMessage, AppError>(
      new ChatMessage({ ...snapshot }),
    ).unwrap();
  }

  /**
   * Atualiza a mensagem de chat com novos dados.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.from(chat.update({ content: "Atualizado" }));
   * ```
   */
  update(
    changes: UpdateChatMessageRequest,
    clock: () => Date = () => new Date(),
  ): Result<ChatMessage, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<ChatMessage, AppError>(validation.ErrorValue())
        .unwrap();
    }

    const nextSnapshot: ChatMessageSnapshot = {
      ...this.snapshot,
      content: changes.content?.trim() ?? this.snapshot.content,
      audioUrl: changes.audioUrl === undefined
        ? this.snapshot.audioUrl
        : sanitizeAudioUrl(changes.audioUrl),
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<ChatMessage, AppError>(
      new ChatMessage(nextSnapshot),
    ).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateChatMessageRequest,
): ResultHandler<void, AppError> => {
  if (!payload.customerId?.trim()) {
    return result.Error<void, AppError>(
      createAppError(
        "CHAT_MESSAGE_INVALID_CUSTOMER",
        "Cliente obrigatorio",
      ),
    );
  }

  if (!payload.orderId?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_ORDER", "Pedido obrigatorio"),
    );
  }

  if (!ALLOWED_ROLES.includes(payload.role)) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_ROLE", "Role invalida"),
    );
  }

  if (!payload.content?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_CONTENT", "Conteudo obrigatorio"),
    );
  }

  if (payload.audioUrl !== undefined && !isValidUrl(payload.audioUrl)) {
    return result.Error<void, AppError>(
      createAppError(
        "CHAT_MESSAGE_INVALID_AUDIO_URL",
        "AudioUrl invalida",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: ChatMessageSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_ID", "Id obrigatorio"),
    );
  }

  const payloadValidation = validateCreatePayload({
    customerId: snapshot.customerId,
    orderId: snapshot.orderId,
    role: snapshot.role,
    content: snapshot.content,
    audioUrl: snapshot.audioUrl ?? undefined,
    email: snapshot.email ?? null,
    chatId: snapshot.chatId ?? null,
  });
  if (payloadValidation.isError()) {
    return payloadValidation;
  }

  if (typeof snapshot.active !== "boolean") {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_ACTIVE", "Flag active obrigatoria"),
    );
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  snapshot: ChatMessageSnapshot,
  changes: UpdateChatMessageRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.content !== undefined && !changes.content.trim()) {
    return result.Error<void, AppError>(
      createAppError("CHAT_MESSAGE_INVALID_CONTENT", "Conteudo obrigatorio"),
    );
  }

  if (changes.audioUrl !== undefined && !isValidUrl(changes.audioUrl)) {
    return result.Error<void, AppError>(
      createAppError(
        "CHAT_MESSAGE_INVALID_AUDIO_URL",
        "AudioUrl invalida",
      ),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const sanitizeAudioUrl = (value: string | null | undefined): string | null => {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const isIsoDate = (value: string): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const date = Date.parse(value);
  return Number.isFinite(date);
};

const isValidUrl = (value: string | null | undefined): boolean => {
  if (value === null || value === undefined) {
    return true;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }
  try {
    new URL(trimmed);
    return true;
  } catch {
    return false;
  }
};

const ALLOWED_ROLES: ChatMessageRole[] = ["agent", "customer", "system"];
