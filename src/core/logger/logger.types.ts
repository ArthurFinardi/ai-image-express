import type { Result } from "../helpers/index.ts";
import type { AppError } from "../helpers/index.ts";

export type LogLevel = "info" | "error" | "warn" | "debug";

/**
 * Estrutura padrao para entradas de log.
 * Exemplo de uso:
 * ```ts
 * const entry: LogEntry = {
 *   level: "info",
 *   message: "request:start",
 *   metadata: { path: "/products" },
 * };
 * ```
 */
export interface LogEntry {
  level: LogLevel;
  message: string;
  metadata?: Record<string, unknown>;
  error?: unknown;
}

/**
 * Assinatura generica para loggers.
 */
export interface Logger {
  log(
    entry: LogEntry,
  ): Promise<Result<void, AppError>> | Result<void, AppError>;
}
