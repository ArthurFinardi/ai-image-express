import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type { ChatMessage, ChatMessageSnapshot } from "../domain/index.ts";
import type {
  CreateChatMessageRequest,
  IChatMessageViewModel,
  UpdateChatMessageRequest,
} from "./chat_message.viewmodel.ts";
import { chatMessageOpenApiDocument } from "./chat_message.openapi.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput = Record<string, unknown> | Array<Record<string, unknown>>;

/**
 * Cria rotas HTTP para mensagens de chat.
 * Exemplo de uso:
 * ```ts
 * const app = createChatMessageApi(viewModel);
 * ```
 */
export const createChatMessageApi = (
  viewModel: IChatMessageViewModel,
): Hono => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "Chat Messages API",
    specUrl: "./openapi.json",
  });

  app.get("/openapi.json", (c: Context) => c.json(chatMessageOpenApiDocument));
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.get("/", async (c: Context) => {
    const outcome = await viewModel.list();
    return handleResult<ChatMessage[]>(
      c,
      outcome,
      (list) => list.map((item) => toChatMessageJson(item.toSnapshot())),
    );
  });

  app.get("/search", async (c: Context) => {
    const term = c.req.query("name") ?? c.req.query("q") ?? "";
    const outcome = await viewModel.findByName(term);
    return handleResult<ChatMessage[]>(
      c,
      outcome,
      (list) => list.map((item) => toChatMessageJson(item.toSnapshot())),
    );
  });

  app.get("/:id", async (c: Context) => {
    const outcome = await viewModel.get(c.req.param("id"));
    return handleResult<ChatMessage>(
      c,
      outcome,
      (item) => toChatMessageJson(item.toSnapshot()),
    );
  });

  app.post("/", async (c: Context) => {
    const payload = result.from(
      await parseJson<CreateChatMessageRequest>(c),
    );
    if (payload.isError()) {
      return respondError(c, payload.ErrorValue());
    }
    const outcome = await viewModel.create(payload.SuccessValue());
    return handleResult<ChatMessage>(
      c,
      outcome,
      (item) => toChatMessageJson(item.toSnapshot()),
      201,
    );
  });

  app.put("/:id", async (c: Context) => {
    const body = result.from(
      await parseJson<Partial<UpdateChatMessageRequest>>(c),
    );
    if (body.isError()) {
      return respondError(c, body.ErrorValue());
    }
    const outcome = await viewModel.update({
      ...body.SuccessValue(),
      id: c.req.param("id"),
    });
    return handleResult<ChatMessage>(
      c,
      outcome,
      (item) => toChatMessageJson(item.toSnapshot()),
    );
  });

  app.delete("/:id", async (c: Context) => {
    const outcome = await viewModel.deactivate(c.req.param("id"));
    return handleResult<ChatMessage>(
      c,
      outcome,
      (item) => toChatMessageJson(item.toSnapshot()),
    );
  });

  return app;
};

const handleResult = <T>(
  c: Context,
  outcome: ApiResult<T>,
  mapper: (value: T) => JsonOutput,
  successStatus = 200,
) => {
  const handled = result.from(outcome);
  if (handled.isError()) {
    return respondError(c, handled.ErrorValue());
  }
  return c.json(mapper(handled.SuccessValue()), { status: successStatus });
};

const respondError = (c: Context, error: AppError) => {
  return c.json(
    {
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    },
    { status: error.status ?? 400 },
  );
};

const parseJson = async <T>(c: Context): Promise<Result<T, AppError>> => {
  try {
    const body = await c.req.json<T>();
    return result.Success<T, AppError>(body).unwrap();
  } catch (error) {
    return result.Error<T, AppError>(
      createAppError(
        "CHAT_MESSAGE_INVALID_JSON",
        error instanceof Error ? error.message : "JSON invalido",
      ),
    ).unwrap();
  }
};

const toChatMessageJson = (
  snapshot: ChatMessageSnapshot,
): Record<string, unknown> => ({
  ...snapshot,
});
