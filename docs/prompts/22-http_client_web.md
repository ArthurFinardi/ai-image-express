# Prompt 22 — HTTP Client Web

## Objetivo

Recriar o cliente HTTP padrão utilizado pelo frontend (Fresh) para consumo das
APIs internas. Toda vez que um agente precisar desse utilitário, deve gerar
exatamente o mesmo arquivo, no mesmo caminho, seguindo as diretrizes abaixo.

## Localização

- Caminho: `src/web/shared/infra/http/http.client.ts`
- O arquivo deve conter tanto a interface `IHttpClient` quanto a implementação
  `HttpClient` (e classes/helpers relacionados), além de comentários com
  exemplos de uso.

## Requisitos do Arquivo

1. **Interfaces:**
   - `HttpRequestOptions<TBody>`
   - `HttpResponse<TData>`
   - `IHttpClient`
   - `HttpClientOptions`
2. **Helpers internos:**
   - `serializeQuery`
   - `resolveUrl`
3. **Classe principal:**
   - `HttpClient implements IHttpClient`, com métodos:
     - `request`
     - `get`
     - `post`
     - `put`
     - `patch`
     - `delete`
4. **Comentários “smart”:**
   - Cada interface/classe/método deve explicar sua intenção.
   - Inclua exemplos de uso em blocos `` ```ts `` quando relevante.

## Estrutura Esperada (resumo)

```ts
export interface HttpRequestOptions<TBody = unknown> { ... }
export interface HttpResponse<TData = unknown> { ... }
export interface IHttpClient { ... }
export interface HttpClientOptions { ... }

const serializeQuery = (...) => { ... };
const resolveUrl = (...) => { ... };

export class HttpClient implements IHttpClient {
  constructor(options?: HttpClientOptions) { ... }
  async request(...) { ... }
  get(...) { ... }
  post(...) { ... }
  put(...) { ... }
  patch(...) { ... }
  delete(...) { ... }
}
```

## Exemplo de Uso (para manter no arquivo)

```ts
const client: IHttpClient = new HttpClient({ baseUrl: "/api" });
const { data } = await client.post<User>("/auth/login", {
  json: true,
  body: { email, password },
});
```

## Observações

- Não dividir em múltiplos arquivos.
- Manter `fetch` como base (compatível com Deno/Fresh).
- Lembrar de `json: true` configurar `Content-Type`.
- Tratar `response.ok` e permitir hook `onError`.
