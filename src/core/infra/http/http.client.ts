import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../helpers/index.ts";

export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean>;
  body?: unknown;
  timeoutMs?: number;
}

export interface HttpResponse<T = unknown> {
  status: number;
  headers: Headers;
  data: T;
}

export interface AuthOptions {
  type: "bearer";
  tokenEndpoint: string;
  clientId: string;
  clientSecret: string;
  scope?: string;
}

export interface HttpClient {
  request<T = unknown>(
    request: HttpRequest,
  ): Promise<Result<HttpResponse<T>, AppError>>;
  get<T = unknown>(
    request: Omit<HttpRequest, "method">,
  ): Promise<Result<HttpResponse<T>, AppError>>;
  post<T = unknown>(
    request: Omit<HttpRequest, "method">,
  ): Promise<Result<HttpResponse<T>, AppError>>;
  put<T = unknown>(
    request: Omit<HttpRequest, "method">,
  ): Promise<Result<HttpResponse<T>, AppError>>;
  patch<T = unknown>(
    request: Omit<HttpRequest, "method">,
  ): Promise<Result<HttpResponse<T>, AppError>>;
  delete<T = unknown>(
    request: Omit<HttpRequest, "method">,
  ): Promise<Result<HttpResponse<T>, AppError>>;
  authenticate(options: AuthOptions): Promise<Result<string, AppError>>;
}

/**
 * Cliente HTTP baseado em fetch.
 * Exemplo de uso:
 * ```ts
 * const client = createHttpClient();
 * const response = await client.get<{ items: string[] }>({
 *   url: "https://api.example.com/products",
 *   query: { limit: 10 },
 * });
 * if (response.isSuccess()) {
 *   console.log(response.SuccessValue().data.items);
 * }
 * ```
 */
export const createHttpClient = (
  baseHeaders: Record<string, string> = {},
): HttpClient => {
  const request = async <T>(
    req: HttpRequest,
  ): Promise<Result<HttpResponse<T>, AppError>> => {
    try {
      const controller = new AbortController();
      const timeout = req.timeoutMs ?? 30_000;
      const timeoutHandle = setTimeout(() => controller.abort(), timeout);

      const url = buildUrl(req.url, req.query);
      const response = await fetch(url, {
        method: req.method,
        headers: { ...baseHeaders, ...(req.headers ?? {}) },
        body: req.body ? JSON.stringify(req.body) : undefined,
        signal: controller.signal,
      });
      clearTimeout(timeoutHandle);
      const data = await parseBody<T>(response);

      if (!response.ok) {
        return result.Error<HttpResponse<T>, AppError>(
          createAppError(
            "HTTP_ERROR",
            `Request failed with status ${response.status}`,
            { details: { url, status: response.status, body: data } },
          ),
        ).unwrap();
      }

      return result.Success<HttpResponse<T>, AppError>({
        status: response.status,
        headers: response.headers,
        data,
      }).unwrap();
    } catch (error) {
      return result.Error<HttpResponse<T>, AppError>(
        createAppError(
          "HTTP_REQUEST_FAILED",
          error instanceof Error ? error.message : "Request failed",
          { cause: error },
        ),
      ).unwrap();
    }
  };

  return {
    request,
    get<T>(req: Omit<HttpRequest, "method">) {
      return request<T>({ ...req, method: "GET" });
    },
    post<T>(req: Omit<HttpRequest, "method">) {
      return request<T>({ ...req, method: "POST" });
    },
    put<T>(req: Omit<HttpRequest, "method">) {
      return request<T>({ ...req, method: "PUT" });
    },
    patch<T>(req: Omit<HttpRequest, "method">) {
      return request<T>({ ...req, method: "PATCH" });
    },
    delete<T>(req: Omit<HttpRequest, "method">) {
      return request<T>({ ...req, method: "DELETE" });
    },
    async authenticate(
      options: AuthOptions,
    ): Promise<Result<string, AppError>> {
      const response = result.from(
        await request<{ access_token: string }>({
          method: "POST",
          url: options.tokenEndpoint,
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: buildAuthBody(options),
        }),
      );

      if (response.isError()) {
        return result.Error<string, AppError>(
          response.ErrorValue(),
        ).unwrap();
      }

      const token = response.SuccessValue().data?.access_token;
      if (!token) {
        return result.Error<string, AppError>(
          createAppError("HTTP_AUTH_MISSING_TOKEN", "Token nao retornado"),
        ).unwrap();
      }

      return result.Success<string, AppError>(token).unwrap();
    },
  };
};

const buildUrl = (base: string, query?: HttpRequest["query"]): string => {
  if (!query || Object.keys(query).length === 0) {
    return base;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    params.append(key, String(value));
  }
  return `${base}?${params.toString()}`;
};

const parseBody = async <T>(response: Response): Promise<T> => {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return await response.json();
  }
  return (await response.text()) as unknown as T;
};

const buildAuthBody = (options: AuthOptions): string => {
  const params = new URLSearchParams();
  params.set("grant_type", "client_credentials");
  params.set("client_id", options.clientId);
  params.set("client_secret", options.clientSecret);
  if (options.scope) {
    params.set("scope", options.scope);
  }
  return params.toString();
};
