import {
  type AppError,
  createAppError,
  type Result,
  result,
  ResultHandler,
} from "../../../../core/index.ts";

/**
 * Representa o snapshot persistido de um cliente.
 * Exemplo de uso:
 * ```ts
 * const snapshot: CustomerSnapshot = {
 *   id: crypto.randomUUID(),
 *   externalRef: "CRM-001",
 *   name: "Maria Oliveira",
 *   email: "maria@example.com",
 *   phone: "+55 11 91234-5678",
 *   active: true,
 *   createdAt: new Date().toISOString(),
 *   updatedAt: new Date().toISOString(),
 * };
 * ```
 */
export interface CustomerSnapshot {
  id: string;
  externalRef: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload para criacao de cliente.
 * Exemplo de uso:
 * ```ts
 * const payload: CreateCustomerRequest = {
 *   externalRef: "CRM-001",
 *   name: "Maria Oliveira",
 *   email: "maria@example.com",
 *   phone: "+55 11 91234-5678",
 * };
 * ```
 */
export interface CreateCustomerRequest {
  externalRef: string;
  name: string;
  email: string;
  phone: string;
}

/**
 * Payload para atualizacao de cliente.
 * Exemplo de uso:
 * ```ts
 * const payload: UpdateCustomerRequest = {
 *   id: "customer-id",
 *   name: "Maria Souza",
 * };
 * ```
 */
export interface UpdateCustomerRequest {
  id: string;
  externalRef?: string;
  name?: string;
  email?: string;
  phone?: string;
  active?: boolean;
}

/**
 * Entidade de dominio para clientes.
 */
export class Customer {
  private constructor(private readonly snapshot: CustomerSnapshot) {}

  get id(): string {
    return this.snapshot.id;
  }

  get externalRef(): string {
    return this.snapshot.externalRef;
  }

  get name(): string {
    return this.snapshot.name;
  }

  get email(): string {
    return this.snapshot.email;
  }

  get phone(): string {
    return this.snapshot.phone;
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
   * Retorna snapshot serializavel do cliente.
   * Exemplo de uso:
   * ```ts
   * const json = customer.toSnapshot();
   * ```
   */
  toSnapshot(): CustomerSnapshot {
    return { ...this.snapshot };
  }

  /**
   * Cria um cliente a partir do payload informado.
   * Exemplo de uso:
   * ```ts
   * const created = result.from(Customer.create(payload));
   * ```
   */
  static create(
    payload: CreateCustomerRequest,
    clock: () => Date = () => new Date(),
    idProvider: () => string = () => crypto.randomUUID(),
  ): Result<Customer, AppError> {
    const validation = validateCreatePayload(payload);
    if (validation.isError()) {
      return result.Error<Customer, AppError>(validation.ErrorValue()).unwrap();
    }

    const nowIso = clock().toISOString();
    return result.Success<Customer, AppError>(
      new Customer({
        id: idProvider(),
        externalRef: payload.externalRef.trim(),
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      }),
    ).unwrap();
  }

  /**
   * Restaura um cliente a partir do snapshot persistido.
   * Exemplo de uso:
   * ```ts
   * const restored = result.from(Customer.restore(snapshot));
   * ```
   */
  static restore(snapshot: CustomerSnapshot): Result<Customer, AppError> {
    const validation = validateSnapshot(snapshot);
    if (validation.isError()) {
      return result.Error<Customer, AppError>(validation.ErrorValue()).unwrap();
    }

    return result.Success<Customer, AppError>(
      new Customer({ ...snapshot }),
    ).unwrap();
  }

  /**
   * Retorna nova instancia com dados atualizados.
   * Exemplo de uso:
   * ```ts
   * const updated = result.from(customer.update({ name: "Novo nome" }));
   * ```
   */
  update(
    changes: UpdateCustomerRequest,
    clock: () => Date = () => new Date(),
  ): Result<Customer, AppError> {
    const validation = validateUpdatePayload(this.snapshot, changes);
    if (validation.isError()) {
      return result.Error<Customer, AppError>(validation.ErrorValue()).unwrap();
    }

    const nextSnapshot: CustomerSnapshot = {
      ...this.snapshot,
      externalRef: changes.externalRef?.trim() ?? this.snapshot.externalRef,
      name: changes.name?.trim() ?? this.snapshot.name,
      email: changes.email?.trim() ?? this.snapshot.email,
      phone: changes.phone?.trim() ?? this.snapshot.phone,
      active: changes.active ?? this.snapshot.active,
      updatedAt: clock().toISOString(),
    };

    return result.Success<Customer, AppError>(
      new Customer(nextSnapshot),
    ).unwrap();
  }
}

const validateCreatePayload = (
  payload: CreateCustomerRequest,
): ResultHandler<void, AppError> => {
  if (!payload.externalRef?.trim()) {
    return result.Error<void, AppError>(
      createAppError(
        "CUSTOMER_INVALID_EXTERNAL_REF",
        "Referencia externa obrigatoria",
      ),
    );
  }

  if (!payload.name?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (!isValidEmail(payload.email)) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_EMAIL", "Email invalido"),
    );
  }

  if (!payload.phone?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_PHONE", "Telefone obrigatorio"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateSnapshot = (
  snapshot: CustomerSnapshot,
): ResultHandler<void, AppError> => {
  if (!snapshot.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_ID", "Id obrigatorio"),
    );
  }

  const baseValidation = validateCreatePayload({
    externalRef: snapshot.externalRef,
    name: snapshot.name,
    email: snapshot.email,
    phone: snapshot.phone,
  });
  if (baseValidation.isError()) {
    return baseValidation;
  }

  if (typeof snapshot.active !== "boolean") {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_ACTIVE", "Flag active obrigatoria"),
    );
  }

  if (!isIsoDate(snapshot.createdAt) || !isIsoDate(snapshot.updatedAt)) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_DATES", "Datas invalidas"),
    );
  }

  return result.Success<void, AppError>(undefined);
};

const validateUpdatePayload = (
  current: CustomerSnapshot,
  changes: UpdateCustomerRequest,
): ResultHandler<void, AppError> => {
  if (!changes.id?.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_ID", "Id obrigatorio"),
    );
  }

  if (changes.id !== current.id) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_ID_MISMATCH", "Id nao pode mudar"),
    );
  }

  if (changes.externalRef !== undefined && !changes.externalRef.trim()) {
    return result.Error<void, AppError>(
      createAppError(
        "CUSTOMER_INVALID_EXTERNAL_REF",
        "Referencia externa obrigatoria",
      ),
    );
  }

  if (changes.name !== undefined && !changes.name.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_NAME", "Nome obrigatorio"),
    );
  }

  if (changes.email !== undefined && !isValidEmail(changes.email)) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_EMAIL", "Email invalido"),
    );
  }

  if (changes.phone !== undefined && !changes.phone.trim()) {
    return result.Error<void, AppError>(
      createAppError("CUSTOMER_INVALID_PHONE", "Telefone obrigatorio"),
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

const isValidEmail = (value: string | undefined): boolean => {
  if (!value?.trim()) {
    return false;
  }
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(value.trim());
};
