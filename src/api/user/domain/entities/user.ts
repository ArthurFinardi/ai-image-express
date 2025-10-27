import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Snapshot persistido do usuario.
 * Exemplo de uso:
 * ```ts
 * const snapshot: UserSnapshot = {
 *   id: crypto.randomUUID(),
 *   name: "Joao Henrique",
 *   email: "admin@imageexpress.ai",
 *   roles: ["clients", "orders"],
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 *   lastLoginAt: null,
 * };
 * ```
 */
export interface UserSnapshot {
  id: string;
  name: string;
  email: string;
  roles: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  // Dados cadastrais opcionais
  cpf?: string | null;
  birthDate?: string | null; // ISO string (YYYY-MM-DD ou ISO completo)
  nationality?: string | null;
  birthCity?: string | null;
  // Endereço (opcional)
  addressCep?: string | null;
  addressStreet?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressDistrict?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
}

/**
 * Payload de criacao do usuario.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateUserRequest = {
 *   name: "Joao Henrique",
 *   email: "admin@imageexpress.ai",
 *   roles: ["clients", "orders"],
 *   active: true,
 * };
 * ```
 */
export interface CreateUserRequest {
  name: string;
  email: string;
  roles: string[];
  active?: boolean;
  lastLoginAt?: string | null;
  // Dados cadastrais opcionais no cadastro
  cpf?: string | null;
  birthDate?: string | null;
  nationality?: string | null;
  birthCity?: string | null;
  addressCep?: string | null;
  addressStreet?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressDistrict?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
}

/**
 * Payload de atualizacao do usuario.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateUserRequest = {
 *   id: "user-id",
 *   roles: ["clients", "orders", "logs"],
 * };
 * ```
 */
export interface UpdateUserRequest {
  id: string;
  name?: string;
  email?: string;
  roles?: string[];
  active?: boolean;
  lastLoginAt?: string | null;
  // Campos cadastrais opcionais
  cpf?: string | null;
  birthDate?: string | null;
  nationality?: string | null;
  birthCity?: string | null;
  addressCep?: string | null;
  addressStreet?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressDistrict?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
}

/**
 * Entidade User garantidora das invariantes.
 */
export class User {
  private constructor(private readonly snapshot: UserSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get name(): string {
    return this.snapshot.name;
  }

  get email(): string {
    return this.snapshot.email;
  }

  get roles(): string[] {
    return [...this.snapshot.roles];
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

  get lastLoginAt(): string | null {
    return this.snapshot.lastLoginAt;
  }

  /**
   * Retorna snapshot serializavel.
   */
  toSnapshot(): UserSnapshot {
    return {
      ...this.snapshot,
      roles: [...this.snapshot.roles],
    };
  }

  /**
   * Cria usuario a partir do payload.
   */
  static create(
    payload: CreateUserRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<User, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<User, AppError>(validation.ErrorValue()).unwrap();
    }

    const nowIso = clock().toISOString();
    return result.Success<User, AppError>(
      new User({
        id: idProvider(),
        name: payload.name.trim(),
        email: payload.email.trim(),
        roles: normalizeRoles(payload.roles),
        active: payload.active ?? true,
        createdAt: nowIso,
        updatedAt: nowIso,
        lastLoginAt: sanitizeDate(payload.lastLoginAt),
        cpf: payload.cpf ?? null,
        birthDate: sanitizeDate(payload.birthDate),
        nationality: payload.nationality ?? null,
        birthCity: payload.birthCity ?? null,
        addressCep: payload.addressCep ?? null,
        addressStreet: payload.addressStreet ?? null,
        addressNumber: payload.addressNumber ?? null,
        addressComplement: payload.addressComplement ?? null,
        addressDistrict: payload.addressDistrict ?? null,
        addressCity: payload.addressCity ?? null,
        addressState: payload.addressState ?? null,
      }),
    ).unwrap();
  }

  /**
   * Restaura usuario a partir do snapshot persistido.
   */
  static restore(snapshot: UserSnapshot): Result<User, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<User, AppError>(validation.ErrorValue()).unwrap();
    }

    return result.Success<User, AppError>(
      new User({
        ...snapshot,
        roles: normalizeRoles(snapshot.roles),
      }),
    ).unwrap();
  }

  /**
   * Atualiza dados do usuario.
   */
  update(
    changes: UpdateUserRequest,
    clock: () => Date = () => new Date(),
  ): Result<User, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<User, AppError>(validation.ErrorValue()).unwrap();
    }

    const nextSnapshot: UserSnapshot = {
      ...this.snapshot,
      name: changes.name?.trim() ?? this.snapshot.name,
      email: changes.email?.trim() ?? this.snapshot.email,
      roles: changes.roles
        ? normalizeRoles(changes.roles)
        : this.snapshot.roles,
      active: changes.active ?? this.snapshot.active,
      lastLoginAt: changes.lastLoginAt !== undefined
        ? sanitizeDate(changes.lastLoginAt)
        : this.snapshot.lastLoginAt,
      cpf: ("cpf" in changes) ? (changes.cpf ?? null) : this.snapshot.cpf,
      birthDate: ("birthDate" in changes)
        ? sanitizeDate(changes.birthDate)
        : this.snapshot.birthDate,
      nationality: ("nationality" in changes)
        ? (changes.nationality ?? null)
        : this.snapshot.nationality,
      birthCity: ("birthCity" in changes)
        ? (changes.birthCity ?? null)
        : this.snapshot.birthCity,
      addressCep: ("addressCep" in changes)
        ? (changes.addressCep ?? null)
        : this.snapshot.addressCep,
      addressStreet: ("addressStreet" in changes)
        ? (changes.addressStreet ?? null)
        : this.snapshot.addressStreet,
      addressNumber: ("addressNumber" in changes)
        ? (changes.addressNumber ?? null)
        : this.snapshot.addressNumber,
      addressComplement: ("addressComplement" in changes)
        ? (changes.addressComplement ?? null)
        : this.snapshot.addressComplement,
      addressDistrict: ("addressDistrict" in changes)
        ? (changes.addressDistrict ?? null)
        : this.snapshot.addressDistrict,
      addressCity: ("addressCity" in changes)
        ? (changes.addressCity ?? null)
        : this.snapshot.addressCity,
      addressState: ("addressState" in changes)
        ? (changes.addressState ?? null)
        : this.snapshot.addressState,
      updatedAt: clock().toISOString(),
    };

    return result.Success<User, AppError>(new User(nextSnapshot)).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateUserRequest,
): ResultHandler<void, AppError> => {
  if (!payload.name?.trim()) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (!isValidEmail(payload.email)) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_EMAIL", "Email invalido"),
    );
  }

  if (!Array.isArray(payload.roles) || payload.roles.length === 0) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_ROLES", "Roles obrigatorias"),
    );
  }

  for (const role of payload.roles) {
    if (!role?.trim()) {
      return result.Error<void, AppError>(
        createAppError("USER_INVALID_ROLE", "Role invalida"),
      );
    }
  }

  if (payload.lastLoginAt && !isIsoDate(payload.lastLoginAt)) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_LAST_LOGIN", "Data de login invalida"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: UserSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_ID", "Id obrigatorio"),
    );
  }

  const baseValidation = validateCreatePayload({
    name: snapshot.name,
    email: snapshot.email,
    roles: snapshot.roles,
    active: snapshot.active,
    lastLoginAt: snapshot.lastLoginAt ?? undefined,
  });
  if (baseValidation.isError()) {
    return baseValidation;
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  snapshot: UserSnapshot,
  changes: UpdateUserRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== snapshot.id) {
    return result.Error<void, AppError>(
      createAppError("USER_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.name !== undefined && !changes.name.trim()) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (changes.email !== undefined && !isValidEmail(changes.email)) {
    return result.Error<void, AppError>(
      createAppError("USER_INVALID_EMAIL", "Email invalido"),
    );
  }

  if (changes.roles !== undefined) {
    if (!Array.isArray(changes.roles) || changes.roles.length === 0) {
      return result.Error<void, AppError>(
        createAppError("USER_INVALID_ROLES", "Roles obrigatorias"),
      );
    }
    for (const role of changes.roles) {
      if (!role?.trim()) {
        return result.Error<void, AppError>(
          createAppError("USER_INVALID_ROLE", "Role invalida"),
        );
      }
    }
  }

  if (changes.lastLoginAt !== undefined && changes.lastLoginAt !== null) {
    if (!isIsoDate(changes.lastLoginAt)) {
      return result.Error<void, AppError>(
        createAppError("USER_INVALID_LAST_LOGIN", "Data de login invalida"),
      );
    }
  }

  return result.Success<void, AppError>(undefined);
};

const normalizeRoles = (roles: string[]): string[] => {
  return roles.map((role) => role.trim()).filter((role) => role.length > 0);
};

const sanitizeDate = (
  value: string | null | undefined,
): string | null => {
  if (value === undefined) {
    return null;
  }
  if (value === null) {
    return null;
  }
  return value.trim() || null;
};

const isIsoDate = (value: string): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
};

const isValidEmail = (value: string): boolean => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return false;
  }
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(trimmed);
};
