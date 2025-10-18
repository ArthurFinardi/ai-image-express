/**
 * Representa um resultado que pode ser sucesso (`T`) ou erro (`E`).
 */
export type Result<T, E> = Success<T, E> | Failure<T, E>;

/**
 * Encapsula um resultado ja avaliado, oferecendo metodos de leitura.
 * Exemplo de uso:
 * ```ts
 * const outcome = result.Success<number, Error>(42);
 * if (outcome.isSuccess()) {
 *   console.log(outcome.SuccessValue());
 * }
 * ```
 */
export class ResultHandler<T, E> {
  constructor(private readonly state: Result<T, E>) {}

  /**
   * Retorna `true` quando o resultado representa sucesso.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Success<string, Error>("ok");
   * if (outcome.isSuccess()) {
   *   console.log("sucesso");
   * }
   * ```
   */
  isSuccess(): boolean {
    return this.state.ok;
  }

  /**
   * Retorna `true` quando o resultado representa erro.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Error<string, Error>(new Error("falha"));
   * if (outcome.isError()) {
   *   console.error(outcome.ErrorValue());
   * }
   * ```
   */
  isError(): boolean {
    return !this.state.ok;
  }

  /**
   * Retorna o valor armazenado (sucesso ou erro).
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Success<number, Error>(10);
   * console.log(outcome.Value());
   * ```
   */
  Value(): T | E {
    return this.state.value;
  }

  /**
   * Retorna o valor de sucesso, lançando erro se estiver em estado de falha.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Success<string, Error>("feito");
   * const value = outcome.SuccessValue();
   * ```
   */
  SuccessValue(): T {
    if (!this.state.ok) {
      throw new Error("Result nao representa sucesso");
    }
    return this.state.value;
  }

  /**
   * Retorna o valor de erro, lançando se estiver em estado de sucesso.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Error<string, Error>(new Error("falha"));
   * const err = outcome.ErrorValue();
   * ```
   */
  ErrorValue(): E {
    if (this.state.ok) {
      throw new Error("Result nao representa erro");
    }
    return this.state.value;
  }

  /**
   * Retorna a estrutura `Result<T,E>` para integracao com outros modulos.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Success<number, Error>(1);
   * const union = outcome.unwrap();
   * ```
   */
  unwrap(): Result<T, E> {
    return this.state;
  }
}

class Success<T, E> {
  readonly ok = true as const;
  constructor(public readonly value: T) {}
}

class Failure<T, E> {
  readonly ok = false as const;
  constructor(public readonly value: E) {}
}

/**
 * Factory de resultados com helpers genericos.
 */
export const result = {
  /**
   * Cria um resultado de sucesso.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Success<number, Error>(42);
   * ```
   */
  Success<T, E = never>(value: T): ResultHandler<T, E> {
    return new ResultHandler<T, E>(new Success(value));
  },
  /**
   * Cria um resultado de erro.
   * Exemplo de uso:
   * ```ts
   * const outcome = result.Error<number, Error>(new Error("falha"));
   * ```
   */
  Error<T = never, E = unknown>(value: E): ResultHandler<T, E> {
    return new ResultHandler<T, E>(new Failure(value));
  },
  /**
   * Converte uma estrutura `Result<T,E>` em `ResultHandler`.
   * Exemplo de uso:
   * ```ts
   * const handler = result.from(existingResult);
   * ```
   */
  from<T, E>(state: Result<T, E>): ResultHandler<T, E> {
    return new ResultHandler<T, E>(state);
  },
};
