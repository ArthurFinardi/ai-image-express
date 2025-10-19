import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../helpers/index.ts";
import { nodeProcess } from "../../deps.ts";
import type { LogEntry, Logger } from "./logger.types.ts";

export interface RemoteLoggerOptions {
  endpoint?: string;
  token?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export const createRemoteLogger = (
  options: RemoteLoggerOptions = {},
): Logger => {
  const endpoint = options.endpoint ?? readEnv("LOGGER_URL");
  const token = options.token ?? readEnv("LOGGER_TOKEN");
  const timeoutMs = resolveTimeout(
    options.timeoutMs ?? readEnv("LOGGER_TIMEOUT_MS"),
  );
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!endpoint || !token) {
    return {
      log(_entry: LogEntry): Result<void, AppError> {
        return result.Error<void, AppError>(
          createAppError(
            "LOGGER_REMOTE_CONFIG_ERROR",
            "LOGGER_URL e LOGGER_TOKEN devem estar configurados",
          ),
        ).unwrap();
      },
    };
  }

  return {
    async log(entry: LogEntry): Promise<Result<void, AppError>> {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const payload = buildPayload(entry);

      try {
        const response = await fetchImpl(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!response.ok) {
          return result.Error<void, AppError>(
            createAppError(
              "LOGGER_REMOTE_HTTP_ERROR",
              `Falha ao enviar log (status ${response.status})`,
              {
                details: {
                  status: response.status,
                  statusText: response.statusText,
                },
              },
            ),
          ).unwrap();
        }

        return result.Success<void, AppError>(undefined).unwrap();
      } catch (error) {
        clearTimeout(timer);
        const message =
          error instanceof DOMException && error.name === "AbortError"
            ? "Timeout ao enviar log remoto"
            : error instanceof Error
            ? error.message
            : "Erro inesperado";

        return result.Error<void, AppError>(
          createAppError("LOGGER_REMOTE_FAILURE", message, {
            details: serializeError(error),
          }),
        ).unwrap();
      }
    },
  };
};

const readEnv = (key: string): string | undefined => {
  try {
    if (typeof Deno !== "undefined") {
      const value = Deno.env.get(key);
      if (value) return value;
    }
  } catch {
    // ignore
  }
  try {
    return nodeProcess?.env?.[key];
  } catch {
    return undefined;
  }
};

const resolveTimeout = (value: number | string | undefined): number => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 2000;
};

const buildPayload = (entry: LogEntry) => {
  const metadata = entry.metadata ? { ...entry.metadata } : undefined;
  const errorDetails = entry.error ? serializeError(entry.error) : undefined;

  const meta = {
    ...metadata,
    ...(errorDetails ? { error: errorDetails } : {}),
  };

  return {
    level: entry.level,
    source: extractSource(entry),
    message: entry.message,
    meta: Object.keys(meta).length > 0 ? meta : null,
    createdAt: new Date().toISOString(),
  };
};

const extractSource = (entry: LogEntry): string => {
  const metadata = entry.metadata ?? {};
  const candidates = [
    metadata.source,
    metadata.service,
    metadata.component,
  ];
  const source = candidates.find((value) =>
    typeof value === "string" && value.trim().length > 0
  );
  return typeof source === "string" ? source : "core.logger";
};

const serializeError = (
  error: unknown,
): Record<string, unknown> | undefined => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack ?? null,
    };
  }
  if (error === null || error === undefined) {
    return undefined;
  }
  if (typeof error === "string") {
    return { message: error };
  }
  if (
    typeof error === "number" ||
    typeof error === "boolean" ||
    typeof error === "bigint"
  ) {
    return { value: error };
  }
  if (typeof error === "symbol") {
    return { value: error.toString() };
  }
  if (Array.isArray(error)) {
    return { items: error };
  }
  if (typeof error === "object") {
    return { ...(error as Record<string, unknown>) };
  }
  return undefined;
};
