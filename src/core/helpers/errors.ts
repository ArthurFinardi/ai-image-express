/**
 * Representa um erro estruturado da aplicacao.
 */
export interface AppError {
  code: string;
  message: string;
  status?: number;
  cause?: unknown;
  details?: Record<string, unknown>;
}

export interface AppErrorOptions {
  status?: number;
  cause?: unknown;
  details?: Record<string, unknown>;
}

/**
 * Cria uma instancia de AppError com metadados opcionais.
 * Exemplo de uso:
 * ```ts
 * const err = createAppError("PRODUCT_NOT_FOUND", "Produto nao localizado", {
 *   status: 404,
 *   details: { id: "123" },
 * });
 * ```
 */
export const createAppError = (
  code: string,
  message: string,
  options: AppErrorOptions = {},
): AppError => ({
  code,
  message,
  status: options.status,
  cause: options.cause,
  details: options.details,
});

/**
 * Verifica se um valor eh um AppError.
 * Exemplo de uso:
 * ```ts
 * if (isAppError(error)) {
 *   console.error(error.code);
 * }
 * ```
 */
export const isAppError = (error: unknown): error is AppError =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  "message" in error;

export interface NormalizeAppErrorOptions extends AppErrorOptions {
  code?: string;
  message?: string;
}

/**
 * Converte qualquer erro desconhecido em AppError.
 * Exemplo de uso:
 * ```ts
 * const handled = normalizeAppError(err, {
 *   code: "INTERNAL_SERVER_ERROR",
 *   message: "Erro inesperado",
 *   status: 500,
 * });
 * ```
 */
export const normalizeAppError = (
  input: unknown,
  options: NormalizeAppErrorOptions = {},
): AppError => {
  if (isAppError(input)) {
    return input;
  }

  return createAppError(
    options.code ?? "UNKNOWN_ERROR",
    options.message ?? "Erro nao tratado",
    {
      status: options.status,
      details: options.details,
      cause: input,
    },
  );
};
