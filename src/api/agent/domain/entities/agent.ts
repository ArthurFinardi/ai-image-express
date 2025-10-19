import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Snapshot persistido do agente.
 * Exemplo de uso:
 * ```ts
 * const snapshot: AgentSnapshot = {
 *   id: crypto.randomUUID(),
 *   name: "Aurora",
 *   prompt: "Voce e Aurora...",
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface AgentSnapshot {
  id: string;
  name: string;
  prompt: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload para criacao do agente.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateAgentRequest = {
 *   name: "Aurora",
 *   prompt: "Voce e Aurora...",
 *   active: true,
 * };
 * ```
 */
export interface CreateAgentRequest {
  name: string;
  prompt: string;
  active?: boolean;
}

/**
 * Payload para atualizacao do agente.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateAgentRequest = {
 *   id: "agent-id",
 *   prompt: "Voce e o agente Aurora...",
 * };
 * ```
 */
export interface UpdateAgentRequest {
  id: string;
  name?: string;
  prompt?: string;
  active?: boolean;
}

/**
 * Entidade Agent que concentra regras de validacao.
 */
export class Agent {
  private constructor(private readonly snapshot: AgentSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get name(): string {
    return this.snapshot.name;
  }

  get prompt(): string {
    return this.snapshot.prompt;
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

  /**
   * Retorna snapshot serializavel do agente.
   */
  toSnapshot(): AgentSnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria agente a partir do payload.
   */
  static create(
    payload: CreateAgentRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<Agent, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<Agent, AppError>(validation.ErrorValue()).unwrap();
    }

    const nowIso = clock().toISOString();
    return result.Success<Agent, AppError>(
      new Agent({
        id: idProvider(),
        name: payload.name.trim(),
        prompt: payload.prompt.trim(),
        active: payload.active ?? true,
        createdAt: nowIso,
        updatedAt: nowIso,
      }),
    ).unwrap();
  }

  /**
   * Restaura agente a partir do snapshot persistido.
   */
  static restore(snapshot: AgentSnapshot): Result<Agent, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<Agent, AppError>(validation.ErrorValue()).unwrap();
    }

    return result.Success<Agent, AppError>(new Agent({ ...snapshot })).unwrap();
  }

  /**
   * Atualiza dados do agente.
   */
  update(
    changes: UpdateAgentRequest,
    clock: () => Date = () => new Date(),
  ): Result<Agent, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<Agent, AppError>(validation.ErrorValue()).unwrap();
    }

    const nextSnapshot: AgentSnapshot = {
      ...this.snapshot,
      name: changes.name?.trim() ?? this.snapshot.name,
      prompt: changes.prompt?.trim() ?? this.snapshot.prompt,
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<Agent, AppError>(new Agent(nextSnapshot)).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateAgentRequest,
): ResultHandler<void, AppError> => {
  if (!payload.name?.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (!payload.prompt?.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_PROMPT", "Prompt obrigatorio"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: AgentSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_ID", "Id obrigatorio"),
    );
  }

  const baseValidation = validateCreatePayload({
    name: snapshot.name,
    prompt: snapshot.prompt,
    active: snapshot.active,
  });
  if (baseValidation.isError()) {
    return baseValidation;
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  snapshot: AgentSnapshot,
  changes: UpdateAgentRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("AGENT_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.name !== undefined && !changes.name.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (changes.prompt !== undefined && !changes.prompt.trim()) {
    return result.Error<void, AppError>(
      createAppError("AGENT_INVALID_PROMPT", "Prompt obrigatorio"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const isIsoDate = (value: string): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
};
