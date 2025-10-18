import {
  createAppError,
  result,
  type AppError,
  type Result,
} from "../helpers/index.ts";
import type { LogEntry, Logger } from "./logger.types.ts";

export interface ConsoleLoggerOptions {
  format?: (entry: LogEntry) => string;
}

/**
 * Logger baseado em console.
 * Exemplo de uso:
 * ```ts
 * const logger = createConsoleLogger();
 * logger.log({ level: "info", message: "startup" });
 * ```
 */
export const createConsoleLogger = (
  options: ConsoleLoggerOptions = {},
): Logger => {
  const formatter = options.format ?? defaultFormatter;

  return {
    log(entry: LogEntry): Result<void, AppError> {
      try {
        console.log(formatter(entry), entry.metadata ?? {});
        if (entry.error) {
          console.error("error", entry.error);
        }
        return result.Success<void, AppError>(undefined).unwrap();
      } catch (error) {
        return result.Error<void, AppError>(
          createAppError(
            "LOGGER_CONSOLE_FAILURE",
            error instanceof Error ? error.message : "Console error",
          ),
        ).unwrap();
      }
    },
  };
};

const defaultFormatter = (entry: LogEntry): string => {
  const base = `[${entry.level.toUpperCase()}] ${entry.message}`;
  return entry.metadata ? `${base} :: ${JSON.stringify(entry.metadata)}` : base;
};
