export interface HttpRequestOptions<TBody = unknown> {
  method?: string;
  headers?: HeadersInit;
  /**
   * Objeto de query string. Valores `undefined` ou `null`
   * são ignorados automaticamente.
   */
  query?: Record<string, string | number | boolean | null | undefined>;
  /**
   * Corpo da requisição. Quando `json: true`, ele é serializado automaticamente.
   */
  body?: TBody;
  /**
   * Define se o corpo deve ser serializado como JSON.
   * Quando verdadeiro, define também o header `Content-Type`.
   */
  json?: boolean;
  signal?: AbortSignal;
}

export interface HttpResponse<TData = unknown> {
  data: TData;
  status: number;
  headers: Headers;
}

/**
 * Contrato base para clientes HTTP da camada web.
 *
 * Exemplo:
 * ```ts
 * const client: IHttpClient = new HttpClient({ baseUrl: "/api" });
 * const { data } = await client.get<User>("/user/123");
 * ```
 */
export interface IHttpClient {
  request<TData = unknown, TBody = unknown>(
    url: string,
    options?: HttpRequestOptions<TBody>,
  ): Promise<HttpResponse<TData>>;
  get<TData = unknown>(
    url: string,
    options?: Omit<HttpRequestOptions, "method" | "body" | "json">,
  ): Promise<HttpResponse<TData>>;
  post<TData = unknown, TBody = unknown>(
    url: string,
    options?: HttpRequestOptions<TBody>,
  ): Promise<HttpResponse<TData>>;
  put<TData = unknown, TBody = unknown>(
    url: string,
    options?: HttpRequestOptions<TBody>,
  ): Promise<HttpResponse<TData>>;
  patch<TData = unknown, TBody = unknown>(
    url: string,
    options?: HttpRequestOptions<TBody>,
  ): Promise<HttpResponse<TData>>;
  delete<TData = unknown>(
    url: string,
    options?: Omit<HttpRequestOptions, "method" | "body" | "json">,
  ): Promise<HttpResponse<TData>>;
}

export interface HttpClientOptions {
  baseUrl?: string;
  defaultHeaders?: HeadersInit;
  /**
   * Função para tratar respostas não OK antes de serem propagadas.
   */
  onError?: (response: Response) => Promise<never>;
}

const serializeQuery = (
  query?: HttpRequestOptions["query"],
): string | undefined => {
  if (!query) return undefined;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.append(key, String(value));
  }
  const result = params.toString();
  return result.length > 0 ? result : undefined;
};

const resolveUrl = (baseUrl: string | undefined, url: string) => {
  if (!baseUrl) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return `${baseUrl.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
};

/**
 * Implementação padrão do cliente HTTP baseada no `fetch` do Deno/Fresh.
 *
 * Uso comum:
 * ```ts
 * const client = new HttpClient({ baseUrl: "/api" });
 * const response = await client.post<User>("/auth/login", {
 *   json: true,
 *   body: { email, password },
 * });
 * console.log(response.data);
 * ```
 */
export class HttpClient implements IHttpClient {
  #baseUrl?: string;
  #defaultHeaders: HeadersInit;
  #onError?: HttpClientOptions["onError"];

  constructor(options: HttpClientOptions = {}) {
    this.#baseUrl = options.baseUrl;
    this.#defaultHeaders = options.defaultHeaders ?? {};
    this.#onError = options.onError;
  }

  async request<TData = unknown, TBody = unknown>(
    url: string,
    options: HttpRequestOptions<TBody> = {},
  ): Promise<HttpResponse<TData>> {
    const { method = "GET", headers, body, query, json, signal } = options;
    const resolvedUrl = resolveUrl(this.#baseUrl, url);
    const queryString = serializeQuery(query);
    const finalUrl = queryString
      ? `${resolvedUrl}?${queryString}`
      : resolvedUrl;

    const finalHeaders = new Headers(this.#defaultHeaders);
    if (headers) {
      for (const [key, value] of Object.entries(headers)) {
        finalHeaders.set(key, value as string);
      }
    }
    let requestBody: BodyInit | undefined;
    if (body !== undefined) {
      if (json) {
        finalHeaders.set("Content-Type", "application/json");
        requestBody = JSON.stringify(body);
      } else {
        requestBody = body as BodyInit;
      }
    }

    const response = await fetch(finalUrl, {
      method,
      headers: finalHeaders,
      body: ["GET", "HEAD"].includes(method.toUpperCase())
        ? undefined
        : requestBody,
      signal,
    });

    if (!response.ok) {
      if (this.#onError) {
        return this.#onError(response);
      }
      throw new Error(`HTTP ${response.status} — ${response.statusText}`);
    }

    const contentType = response.headers.get("Content-Type") ?? "";
    const isJson = contentType.includes("application/json");
    const data =
      (isJson ? await response.json() : await response.text()) as TData;

    return {
      data,
      status: response.status,
      headers: response.headers,
    };
  }

  get<TData = unknown>(
    url: string,
    options?: Omit<HttpRequestOptions, "method" | "body" | "json">,
  ) {
    return this.request<TData>(url, { ...options, method: "GET" });
  }

  post<TData = unknown, TBody = unknown>(
    url: string,
    options?: HttpRequestOptions<TBody>,
  ) {
    return this.request<TData, TBody>(url, { ...options, method: "POST" });
  }

  put<TData = unknown, TBody = unknown>(
    url: string,
    options?: HttpRequestOptions<TBody>,
  ) {
    return this.request<TData, TBody>(url, { ...options, method: "PUT" });
  }

  patch<TData = unknown, TBody = unknown>(
    url: string,
    options?: HttpRequestOptions<TBody>,
  ) {
    return this.request<TData, TBody>(url, { ...options, method: "PATCH" });
  }

  delete<TData = unknown>(
    url: string,
    options?: Omit<HttpRequestOptions, "method" | "body" | "json">,
  ) {
    return this.request<TData>(url, { ...options, method: "DELETE" });
  }
}
