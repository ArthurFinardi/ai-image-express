import { type AppError, type Result, result } from "../helpers/index.ts";
import { nodeProcess } from "../../deps.ts";
import type { MiddlewareHandler } from "../../deps.ts";
import type { LogEntry, Logger } from "./logger.types.ts";
import { createConsoleLogger } from "./log.console.ts";
import { createRemoteLogger } from "./log.remote.ts";

export interface LoggerMiddlewareOptions {
  environment?: string;
  localEnvironments?: string[];
  logger?: Logger;
}

/**
 * Determina logger adequado e retorna middleware Hono.
 * Exemplo de uso:
 * ```ts
 * const middleware = createLoggerMiddleware();
 * app.use(\"*\", middleware);
 * ```
 */
export const createLoggerMiddleware = (
  options: LoggerMiddlewareOptions = {},
): MiddlewareHandler => {
  const logger = options.logger ?? createLogger(options);

  return async (c, next) => {
    const start = Date.now();
    logSafe(logger, {
      level: "info",
      message: "request:start",
      metadata: {
        path: c.req.path,
        method: c.req.method,
      },
    });

    try {
      await next();
      logSafe(logger, {
        level: "info",
        message: "request:success",
        metadata: {
          path: c.req.path,
          method: c.req.method,
          status: c.res.status,
          durationMs: Date.now() - start,
        },
      });
    } catch (error) {
      logSafe(logger, {
        level: "error",
        message: "request:error",
        metadata: {
          path: c.req.path,
          method: c.req.method,
          durationMs: Date.now() - start,
        },
        error,
      });
      throw error;
    }
  };
};

/**
 * Cria logger com base no ambiente.
 * Exemplo:
 * ```ts
 * const logger = createLogger({ environment: \"production\" });
 * ```
 */
export const createLogger = (
  options: LoggerMiddlewareOptions = {},
): Logger => {
  const env = options.environment ?? getEnvironment();
  const localEnvs = options.localEnvironments ??
    ["local", "development", "test"];
  const isLocal = localEnvs.includes(env?.toLowerCase() ?? "");
  return isLocal ? createConsoleLogger() : createRemoteLogger();
};

const logSafe = (logger: Logger, entry: LogEntry): Result<void, AppError> => {
  const outcome = logger.log(entry);
  if (result.from(outcome).isError()) {
    console.warn("logger failure", result.from(outcome).ErrorValue());
  }
  return outcome;
};

const getEnvironment = (): string => {
  try {
    return (
      nodeProcess?.env?.LOGGER_ENV ??
        nodeProcess?.env?.NODE_ENV ??
        ""
    );
  } catch {
    return "";
  }
};
