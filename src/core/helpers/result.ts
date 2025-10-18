import type { AppError } from "./errors.ts";

/**
 * Representa o resultado de uma operacao que pode concluir com `T` ou falhar com `AppError`.
 * Mantem os fluxos do dominio expressivos sem depender de excecoes.
 */
export type Result<T> = Success<T> | Failure<T>;

/**
 * Involucro tipado para resultados bem-sucedidos. Guarda o valor calculado e auxilia nos guards.
 */
export class Success<T> {
  readonly ok = true as const;
  constructor(public readonly value: T) {}

  /**
   * Type guard que confere se o resultado eh sucesso.
   * Exemplo de uso:
   * ```ts
   * const retorno = result.success(42);
   * if (retorno.isSuccess()) {
   *   console.log(retorno.value);
   * }
   * ```
   */
  isSuccess(): this is Success<T> {
    return true;
  }

  /**
   * Type guard que confere se o resultado eh erro.
   * Exemplo de uso:
   * ```ts
   * const retorno = result.success(42);
   * if (retorno.isError()) {
   *   console.error(retorno.value);
   * }
   * ```
   */
  isError(): this is Failure<T> {
    return false;
  }
}

/**
 * Involucro tipado para resultados com falha. Guarda o erro produzido e auxilia nos guards.
 */
export class Failure<T> {
  readonly ok = false as const;
  constructor(public readonly value: AppError) {}

  /**
   * Type guard que confere se o resultado eh sucesso.
   * Exemplo de uso:
   * ```ts
   * const retorno = result.error(createAppError("ERRO", "mensagem"));
   * if (retorno.isSuccess()) {
   *   console.log(retorno.value);
   * }
   * ```
   */
  isSuccess(): this is Success<T> {
    return false;
  }

  /**
   * Type guard que confere se o resultado eh erro.
   * Exemplo de uso:
   * ```ts
   * const retorno = result.error(createAppError("ERRO", "mensagem"));
   * if (retorno.isError()) {
   *   console.error(retorno.value);
   * }
   * ```
   */
  isError(): this is Failure<T> {
    return true;
  }
}

/**
 * Helper que cria um ramo de sucesso sem expor os construtores.
 * Exemplo de uso:
 * ```ts
 * const retorno = result.success({ id: "1" });
 * ```
 */
const success = <T>(value: T): Result<T> => new Success<T>(value);
/**
 * Helper que cria um ramo de falha sem expor os construtores.
 * Exemplo de uso:
 * ```ts
 * const retorno = result.error(
 *   createAppError("INTERNAL", "falha inesperada"),
 * );
 * ```
 */
const error = <T>(value: AppError): Result<T> => new Failure<T>(value);

/**
 * Type guard que restringe para `Success`.
 * Exemplo de uso:
 * ```ts
 * const retorno = executarAcao();
 * if (result.isSuccess(retorno)) {
 *   console.log(retorno.value);
 * }
 * ```
 */
const isSuccess = <T>(resultValue: Result<T>): resultValue is Success<T> =>
  resultValue.ok;
/**
 * Type guard que restringe para `Failure`.
 * Exemplo de uso:
 * ```ts
 * const retorno = executarAcao();
 * if (result.isError(retorno)) {
 *   console.error(retorno.value);
 * }
 * ```
 */
const isError = <T>(resultValue: Result<T>): resultValue is Failure<T> =>
  !resultValue.ok;

/**
 * Retorna o payload encapsulado em qualquer ramo preservando a tipagem.
 * Exemplo de uso:
 * ```ts
 * const retorno = executarAcao();
 * const payload = result.value(retorno);
 * ```
 */
const value = <T>(resultValue: Result<T>): T | AppError => resultValue.value;

/**
 * Namespace centralizado para criar e interrogar valores `Result`.
 */
export const result = {
  success,
  error,
  isSuccess,
  isError,
  value,
};
