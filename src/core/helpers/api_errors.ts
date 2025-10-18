import { createAppError, normalizeAppError } from "./errors.ts";
import type { AppError } from "./errors.ts";

/**
 * Opcoes extras aceitas pelos factories de erro.
 */
export interface ApiErrorOptions {
  code?: string;
  details?: Record<string, unknown>;
  cause?: unknown;
}

/**
 * Fabrica erros HTTP padronizados para camadas de apresentacao.
 */
export class ApiErrors {
  /**
   * Cria um erro 400 com codigo padrao `BAD_REQUEST`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.badRequest("Payload invalido", {
   *   details: { campo: "title" },
   * });
   * ```
   */
  public static badRequest(
    message = "Bad Request",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("BAD_REQUEST", 400, message, options);
  }

  /**
   * Cria um erro 401 com codigo padrao `UNAUTHORIZED`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.unauthorized("Token invalido");
   * ```
   */
  public static unauthorized(
    message = "Unauthorized",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("UNAUTHORIZED", 401, message, options);
  }

  /**
   * Cria um erro 403 com codigo padrao `FORBIDDEN`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.forbidden("Acesso negado");
   * ```
   */
  public static forbidden(
    message = "Forbidden",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("FORBIDDEN", 403, message, options);
  }

  /**
   * Cria um erro 404 com codigo padrao `NOT_FOUND`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.notFound("Produto nao encontrado");
   * ```
   */
  public static notFound(
    message = "Not Found",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("NOT_FOUND", 404, message, options);
  }

  /**
   * Cria um erro 405 com codigo padrao `METHOD_NOT_ALLOWED`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.methodNotAllowed("Use POST");
   * ```
   */
  public static methodNotAllowed(
    message = "Method Not Allowed",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("METHOD_NOT_ALLOWED", 405, message, options);
  }

  /**
   * Cria um erro 409 com codigo padrao `CONFLICT`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.conflict("Produto duplicado");
   * ```
   */
  public static conflict(
    message = "Conflict",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("CONFLICT", 409, message, options);
  }

  /**
   * Cria um erro 410 com codigo padrao `GONE`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.gone("Recurso removido");
   * ```
   */
  public static gone(
    message = "Gone",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("GONE", 410, message, options);
  }

  /**
   * Cria um erro 412 com codigo padrao `PRECONDITION_FAILED`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.preconditionFailed("Versao desatualizada");
   * ```
   */
  public static preconditionFailed(
    message = "Precondition Failed",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("PRECONDITION_FAILED", 412, message, options);
  }

  /**
   * Cria um erro 415 com codigo padrao `UNSUPPORTED_MEDIA_TYPE`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.unsupportedMediaType("Formato nao suportado");
   * ```
   */
  public static unsupportedMediaType(
    message = "Unsupported Media Type",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("UNSUPPORTED_MEDIA_TYPE", 415, message, options);
  }

  /**
   * Cria um erro 422 com codigo padrao `UNPROCESSABLE_ENTITY`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.unprocessableEntity("Dados invalidos", {
   *   details: { campo: "price" },
   * });
   * ```
   */
  public static unprocessableEntity(
    message = "Unprocessable Entity",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("UNPROCESSABLE_ENTITY", 422, message, options);
  }

  /**
   * Cria um erro 429 com codigo padrao `TOO_MANY_REQUESTS`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.tooManyRequests("Limite excedido");
   * ```
   */
  public static tooManyRequests(
    message = "Too Many Requests",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("TOO_MANY_REQUESTS", 429, message, options);
  }

  /**
   * Cria um erro 500 com codigo padrao `INTERNAL_SERVER_ERROR`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.internal("Falha inesperada", { cause: err });
   * ```
   */
  public static internal(
    message = "Internal Server Error",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("INTERNAL_SERVER_ERROR", 500, message, options);
  }

  /**
   * Cria um erro 501 com codigo padrao `NOT_IMPLEMENTED`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.notImplemented("Funcao indisponivel");
   * ```
   */
  public static notImplemented(
    message = "Not Implemented",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("NOT_IMPLEMENTED", 501, message, options);
  }

  /**
   * Cria um erro 502 com codigo padrao `BAD_GATEWAY`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.badGateway("Servico externo falhou");
   * ```
   */
  public static badGateway(
    message = "Bad Gateway",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("BAD_GATEWAY", 502, message, options);
  }

  /**
   * Cria um erro 503 com codigo padrao `SERVICE_UNAVAILABLE`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.serviceUnavailable("Dependencia offline");
   * ```
   */
  public static serviceUnavailable(
    message = "Service Unavailable",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("SERVICE_UNAVAILABLE", 503, message, options);
  }

  /**
   * Cria um erro 504 com codigo padrao `GATEWAY_TIMEOUT`.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.gatewayTimeout("Timeout no provedor");
   * ```
   */
  public static gatewayTimeout(
    message = "Gateway Timeout",
    options?: ApiErrorOptions,
  ): AppError {
    return this.create("GATEWAY_TIMEOUT", 504, message, options);
  }

  /**
   * Cria um erro customizado com status e codigo definidos manualmente.
   * Exemplo de uso:
   * ```ts
   * throw ApiErrors.custom("BILLING_EXPIRED", 402, "Pagamento necessario");
   * ```
   */
  public static custom(
    code: string,
    status: number,
    message: string,
    options?: ApiErrorOptions,
  ): AppError {
    return createAppError(code, message, {
      status,
      details: options?.details,
      cause: options?.cause,
    });
  }

  /**
   * Normaliza qualquer erro desconhecido para AppError.
   * Exemplo de uso:
   * ```ts
   * const appError = ApiErrors.fromUnknown(err);
   * throw appError;
   * ```
   */
  public static fromUnknown(
    error: unknown,
    fallback: {
      code?: string;
      status?: number;
      message?: string;
      details?: Record<string, unknown>;
    } = {},
  ): AppError {
    return normalizeAppError(error, {
      code: fallback.code ?? "INTERNAL_SERVER_ERROR",
      message: fallback.message ?? "Erro inesperado",
      status: fallback.status ?? 500,
      details: fallback.details,
    });
  }

  private static create(
    defaultCode: string,
    status: number,
    message: string,
    options?: ApiErrorOptions,
  ): AppError {
    const code = options?.code ?? defaultCode;
    return createAppError(code, message, {
      status,
      details: options?.details,
      cause: options?.cause,
    });
  }
}
