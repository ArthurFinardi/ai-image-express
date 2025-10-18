import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../helpers/index.ts";
import type { LogEntry, Logger } from "./logger.types.ts";

export interface RemoteLoggerOptions {
  endpoint?: string;
}

/**
 * Stub para logger remoto. Atualmente apenas retorna erro "nao implementado".
 */
export const createRemoteLogger = (
  _options: RemoteLoggerOptions = {},
): Logger => ({
  log(_entry: LogEntry): Result<void, AppError> {
    return result.Error<void, AppError>(
      createAppError(
        "LOGGER_REMOTE_NOT_IMPLEMENTED",
        "Logger remoto nao configurado",
      ),
    ).unwrap();
  },
});
