import { type Result, result } from "./result.ts";

/**
 * Utilitarios para serializacao e desserializacao JSON.
 */
const toJson = <T>(value: T): Result<string, Error> => {
  try {
    return result.Success<string, Error>(JSON.stringify(value, null, 2))
      .unwrap();
  } catch (error) {
    return result.Error<string, Error>(
      error instanceof Error ? error : new Error(String(error)),
    ).unwrap();
  }
};

/**
 * Converte uma string JSON para objeto tipado.
 * Exemplo de uso:
 * ```ts
 * const parsed = jsonHelper.fromJson<{ id: string }>('{"id":"1"}');
 * ```
 */
const fromJson = <T>(json: string): Result<T, Error> => {
  try {
    return result.Success<T, Error>(JSON.parse(json) as T).unwrap();
  } catch (error) {
    return result.Error<T, Error>(
      error instanceof Error ? error : new Error(String(error)),
    ).unwrap();
  }
};

export const jsonHelper = {
  toJson,
  fromJson,
};
