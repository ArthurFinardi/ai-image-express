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
  forceConsole?: boolean;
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
    await logSafe(logger, {
      level: "info",
      message: "request:start",
      metadata: {
        path: c.req.path,
        method: c.req.method,
      },
    });

    try {
      await next();
      await logSafe(logger, {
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
      await logSafe(logger, {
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
  if (options.forceConsole) {
    return createConsoleLogger();
  }
  const env = options.environment ?? getEnvironment();
  const localEnvs = options.localEnvironments ??
    ["local", "development", "test"];
  const isLocal = localEnvs.includes(env?.toLowerCase() ?? "");
  if (isLocal) {
    return createConsoleLogger();
  }

  const endpoint = readEnv("LOGGER_URL");
  const token = readEnv("LOGGER_TOKEN");
  const timeout = readEnv("LOGGER_TIMEOUT_MS");

  if (endpoint && token) {
    return createRemoteLogger({
      endpoint,
      token,
      timeoutMs: timeout ? Number.parseInt(timeout, 10) : undefined,
    });
  }

  return createConsoleLogger();
};

const logSafe = async (
  logger: Logger,
  entry: LogEntry,
): Promise<Result<void, AppError>> => {
  const outcome = await logger.log(entry);
  const handled = result.from(outcome);
  if (handled.isError()) {
    console.warn("logger failure", handled.ErrorValue());
  }
  return handled.unwrap();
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

const readEnv = (key: string): string | undefined => {
  try {
    if (typeof Deno !== "undefined") {
      const value = Deno.env.get(key);
      if (value) return value;
    }
  } catch {
    // ignore access errors
  }
  try {
    return nodeProcess?.env?.[key];
  } catch {
    return undefined;
  }
};
